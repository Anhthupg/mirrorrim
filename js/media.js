// Camera side effects: listing devices, keeping exactly one open stream per chosen camera, and applying
// camera settings. Streams are not state (they cannot be serialized); this module owns them and reports
// status and capabilities back through dispatch.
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
  streams.set(id, { stream, res: "screen", share: true });
  const kind = ["monitor", "window", "browser"].includes(track.getSettings().displaySurface) ? track.getSettings().displaySurface : "monitor";
  dispatch({ type: "share", id, i, share: { kind, n: shareCount, label: track.label } }); // registers AND places it in view i
  const st = track.getSettings();
  dispatch({ type: "status", id, status: { state: "live", w: st.width, h: st.height, fps: Math.round(st.frameRate || 0) } });
  track.addEventListener("ended", () => {
    streams.delete(id);
    dispatch({ type: "unshare", id });
  });
  return id;
}

// Ask once for camera permission so Chrome reveals device names; the probe stream is closed at once.
export async function unlock() {
  const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  s.getTracks().forEach((tr) => tr.stop());
}

export async function listCameras() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === "videoinput").map((d) => ({ id: d.deviceId, label: d.label }));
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

// Bring open streams in line with state: open chosen cameras, close dropped ones, reopen on resolution change.
export function reconcile(state, dispatch) {
  const present = new Set(state.devices.map((d) => d.id));
  const shared = new Set(state.slots.filter((id) => id && state.shares[id]));
  const want = new Set(state.slots.filter((id) => id && present.has(id)));
  for (const [id, e] of streams) {
    if (e.share) { // a shared screen: stop sharing once no view shows it
      if (!shared.has(id)) { // stopping a track fires no "ended", so the share is removed here (Chrome's bar goes away)
        e.stream.getTracks().forEach((tr) => tr.stop());
        streams.delete(id);
        dispatch({ type: "unshare", id });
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

// A replug or a new device list gives failed cameras another chance.
export const clearFailed = () => failed.clear();

// The "Retry" button: close whatever is there and open this camera again.
export function reopen(id, state, dispatch) {
  failed.delete(id);
  const e = streams.get(id);
  if (e && !e.share) {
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
