// Camera and microphone side effects: listing devices, keeping exactly one open stream per chosen camera (and one
// for the chosen microphone), and applying camera settings. Streams are not state (they cannot be serialized); this
// module owns them and reports status and capabilities back through dispatch.
import { CAM_CONTROLS } from "./controls.js";

const streams = new Map(); // deviceId → {stream, res}
const pending = new Set();
const failed = new Map(); // deviceId → res it failed at; not retried until reopen(), a new resolution or a replug
let queue = Promise.resolve(); // cameras open ONE AT A TIME: opening several USB webcams at once can make one fail
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RETRY = new Set(["NotReadableError", "AbortError", "TrackStartError"]); // "busy" errors worth a second try

export const getStream = (id) => streams.get(id)?.stream || null;
let shareCount = 0;

// Share a screen or a window as one more source. Must be called straight from a click (Chrome asks what to share).
// The stream lives here under a "screen:…" id; when the user stops sharing, the view is cleared.
export async function shareScreen(i, dispatch) {
  const controller = "CaptureController" in window ? new CaptureController() : null;
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: { ideal: 30 }, displaySurface: "window" }, // Chrome's chooser opens on "Window" (tab sharing puts a bar on every tab)
    audio: false,
    systemAudio: "exclude",
    selfBrowserSurface: "exclude", // this app itself is not offered (a mirror inside a mirror)
    surfaceSwitching: "exclude", // no "Share this tab instead" button on the other tabs
    ...(controller ? { controller } : {}),
  });
  try { controller?.setFocusBehavior("no-focus-change"); } catch { /* whole screen: nothing to focus */ } // stay on this app
  const track = stream.getVideoTracks()[0];
  shareCount += 1;
  const id = `screen:${shareCount}:${Date.now()}`;
  const surface = ["monitor", "window", "browser"].includes(track.getSettings().displaySurface) ? track.getSettings().displaySurface : "monitor";
  addExtra(id, stream, () => stream.getTracks().forEach((tr) => tr.stop()));
  dispatch({ type: "addSource", id, i, source: { kind: "screen", surface, n: shareCount, label: track.label } }); // registers AND places it in view i
  const st = track.getSettings();
  dispatch({ type: "status", id, status: { state: "live", w: st.width, h: st.height, fps: Math.round(st.frameRate || 0) } });
  track.addEventListener("ended", () => {
    streams.delete(id);
    dispatch({ type: "dropSource", id });
  });
  return id;
}

// A source that is not a plugged-in camera (sources.js): its stream, and how to close it once no view shows it.
export function addExtra(id, stream, close) {
  streams.set(id, { stream, res: "extra", extra: true, close });
}
export const dropExtra = (id) => streams.delete(id);

// Ask once for camera permission so Chrome reveals device names; the probe stream is closed at once.
export async function unlock() {
  const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  s.getTracks().forEach((tr) => tr.stop());
}

// Same for the microphone (Chrome asks separately for cameras and microphones).
export async function unlockMic() {
  const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  s.getTracks().forEach((tr) => tr.stop());
}

// Cameras and microphones. Before permission Chrome lists at most one of each, with no name and no id.
export async function listDevices() {
  const all = await navigator.mediaDevices.enumerateDevices();
  const pick = (kind) => all.filter((d) => d.kind === kind && d.deviceId).map((d) => ({ id: d.deviceId, label: d.label }));
  return { cams: pick("videoinput"), mics: pick("audioinput") };
}

// ---- microphone: one stream for the chosen one ----
// For music the browser's speech processing is turned OFF: echo cancellation, noise suppression and automatic
// gain would thin out or pump the instrument's sound. The status says what Chrome actually applied.
const MIC = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 }, sampleRate: { ideal: 48000 } };
let mic = null; // {id, stream}
let micPending = null;
let micFailed = null; // id that failed; tried again after a replug or another choice
let micWanted = null;
export const getMic = () => mic?.stream || null;

function reconcileMic(state, dispatch) {
  const want = state.mic && state.mics.some((m) => m.id === state.mic) ? state.mic : null;
  if (want !== micWanted) { micWanted = want; micFailed = null; } // a new choice gets a fresh try
  if (micPending && micPending !== want) micPending = null; // an opening no longer wanted is closed when it lands
  if (mic && mic.id !== want) {
    mic.stream.getTracks().forEach((tr) => tr.stop());
    mic = null;
    dispatch({ type: "micStatus", status: { state: "off" } });
  }
  if (!want && !mic && state.micStatus.state !== "off") dispatch({ type: "micStatus", status: { state: "off" } }); // "(no sound)" clears an old error
  if (!want || mic || micPending === want || micFailed === want) return;
  micPending = want;
  dispatch({ type: "micStatus", status: { state: "opening" } });
  navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: want }, ...MIC }, video: false }).then((stream) => {
    if (micPending !== want) { stream.getTracks().forEach((tr) => tr.stop()); return; } // the choice changed meanwhile
    mic = { id: want, stream };
    const tr = stream.getAudioTracks()[0];
    const st = tr.getSettings();
    tr.addEventListener("ended", () => { // unplugged
      if (mic?.stream !== stream) return;
      mic = null;
      dispatch({ type: "micStatus", status: { state: "error", name: "ended" } });
    });
    dispatch({ type: "micStatus", status: { state: "live", rate: st.sampleRate, ch: st.channelCount,
      on: ["echoCancellation", "noiseSuppression", "autoGainControl"].filter((k) => st[k] === true) } });
  }, (e) => {
    if (micPending !== want) return;
    micFailed = want;
    dispatch({ type: "micStatus", status: { state: "error", name: e.name } });
  }).finally(() => { if (micPending === want) micPending = null; });
}

// The controls this camera reports (only those in the CAM_CONTROLS registry), with current values.
function readCaps(track) {
  const cap = track.getCapabilities ? track.getCapabilities() : {};
  const set = track.getSettings();
  const out = [];
  for (const c of CAM_CONTROLS) {
    const k = cap[c.id];
    if (k === undefined) continue;
    if (c.kind === "mode" && Array.isArray(k) && k.length > 1) out.push({ id: c.id, kind: "mode", options: k, value: set[c.id] });
    if (c.kind === "range" && typeof k === "object" && k.max > k.min) {
      out.push({ id: c.id, kind: "range", min: k.min, max: k.max, step: k.step || 1, value: set[c.id] });
    }
  }
  return out;
}

async function applySettings(track, settings) {
  if (!settings || !Object.keys(settings).length) return;
  try {
    await track.applyConstraints({ advanced: [settings] });
  } catch { /* a setting the camera refuses is skipped; caps show what actually stuck */ }
}

// Bring open streams in line with state: open chosen cameras, close dropped ones, reopen on resolution change;
// same for the microphone.
export function reconcile(state, dispatch) {
  reconcileMic(state, dispatch);
  const present = new Set(state.devices.map((d) => d.id));
  const shown = new Set(state.slots.filter((id) => id && state.extras[id]));
  const want = new Set(state.slots.filter((id) => id && present.has(id)));
  for (const [id, e] of streams) {
    if (e.extra) { // a shared screen or a phone: closed once no view shows it
      if (!shown.has(id)) { // stopping a track fires no "ended", so it is removed here (Chrome's sharing bar goes away)
        streams.delete(id);
        e.close();
        dispatch({ type: "dropSource", id });
      }
      continue;
    }
    if (!want.has(id) || e.res !== state.res) {
      e.stream.getTracks().forEach((tr) => tr.stop());
      streams.delete(id);
    }
  }
  for (const id of want) {
    if (streams.has(id) || pending.has(id) || failed.get(id) === state.res) continue;
    open(id, state, dispatch);
  }
}

// A replug or a new device list gives failed cameras (and a failed microphone) another chance.
export const clearFailed = () => { failed.clear(); micFailed = null; };

// The "Retry" button: close whatever is there and open this camera again.
export function reopen(id, state, dispatch) {
  failed.delete(id);
  const e = streams.get(id);
  if (e && !e.extra) {
    e.stream.getTracks().forEach((tr) => tr.stop());
    streams.delete(id);
  }
  reconcile(state, dispatch);
}

function open(id, state, dispatch) {
  pending.add(id);
  const res = state.res;
  const settings = state.camSettings[id];
  dispatch({ type: "status", id, status: { state: "opening" } });
  queue = queue.then(() => openNow(id, res, settings, dispatch)).catch(() => {});
}

async function openNow(id, res, settings, dispatch) {
  const [w, h] = res.split("x").map(Number);
  let last = null;
  try {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: id }, width: { ideal: w }, height: { ideal: h } },
          audio: false,
        });
        const track = stream.getVideoTracks()[0];
        await applySettings(track, settings); // the saved studio settings for this camera
        streams.set(id, { stream, res });
        failed.delete(id);
        const st = track.getSettings();
        dispatch({ type: "caps", id, caps: readCaps(track) });
        dispatch({ type: "status", id, status: { state: "live", w: st.width, h: st.height, fps: Math.round(st.frameRate || 0) } });
        return;
      } catch (e) {
        last = e;
        if (!RETRY.has(e.name)) break;
        dispatch({ type: "status", id, status: { state: "opening", attempt: attempt + 1 } });
        await sleep(800 * attempt);
      }
    }
    failed.set(id, res);
    dispatch({ type: "status", id, status: { state: "error", name: last?.name || "Error" } });
  } finally {
    pending.delete(id);
  }
}

// Apply what state now says for this camera (after camSet), or put it back on automatic (after camReset).
export async function syncCamera(id, settings, dispatch, reset = false) {
  const e = streams.get(id);
  if (!e) return;
  const track = e.stream.getVideoTracks()[0];
  if (reset) {
    const cap = track.getCapabilities ? track.getCapabilities() : {};
    const auto = {};
    for (const c of CAM_CONTROLS) {
      if (c.kind === "mode" && Array.isArray(cap[c.id]) && cap[c.id].includes("continuous")) auto[c.id] = "continuous";
    }
    await applySettings(track, auto);
  } else {
    await applySettings(track, settings);
  }
  dispatch({ type: "caps", id, caps: readCaps(track) });
}
