// Wiring: store ↔ components ↔ side effects (cameras, microphone, screen sharing, recording, snapshots, pose).
// Nothing here renders by hand.
import { dispatch, subscribe, getState, viewSnapshot } from "./store.js";
import * as media from "./media.js";
import * as rec from "./recorder.js";
import * as pose from "./pose.js";
import * as hands from "./hands.js";
import * as folder from "./folder.js";
import * as composite from "./composite.js";
import * as skeletonLog from "./skeleton-log.js";
import * as phoneLink from "./phone-link.js";
import * as qrScan from "./qr-scan.js";
import * as memory from "./memory.js";
import { GESTURES, tracker } from "./gesture.js";
import { buildPanel } from "./panel.js";
import { buildStage } from "./stage.js";
import { bindKeys } from "./keys.js";
import { activeSlots } from "./layouts.js";
import { allNames, micNames } from "./names.js";
import { PAGE_OPENED, ms } from "./clock.js";
import { APP, BUILD } from "./brand.js";
import { t } from "./strings.js";

// The event log document. extra = {recording: {stamp, start_call_ms, stop_call_ms, files}} when saved at the end of a
// recording, {clip: {…}} when the last 90 seconds are saved (memory.js); every file's start_ms / stop_ms on the same clock.
function logDocument(extra = {}) {
  const s = getState();
  const names = allNames(s);
  const mics = micNames(s);
  return JSON.stringify({
    app: APP.name,
    build: BUILD,
    page_opened: PAGE_OPENED,
    saved: new Date().toISOString(),
    note: "ms = milliseconds since the page opened: one clock for this log, every recorded file (start_ms, stop_ms) and the skeleton file. Wall time = page_opened + ms.",
    note_vi: "ms = mili giây từ lúc mở trang: một đồng hồ cho nhật ký này, mọi file ghi (start_ms, stop_ms) và file khung xương. Giờ thật = page_opened + ms.",
    ...extra,
    sources: [...s.devices.map((d) => ({ name: names[d.id], label: d.label })),
      ...Object.entries(s.extras).map(([id, x]) => ({ name: names[id], ...x })),
      ...s.mics.map((m) => ({ name: mics[m.id], label: m.label, microphone: true, chosen: m.id === s.mic }))],
    microphone: s.mic ? { name: mics[s.mic] || null, status: s.micStatus } : null,
    now: viewSnapshot(s),
    entries: s.log,
  }, null, 1);
}

async function refresh() {
  media.clearFailed(); // a replug or a new device list: failed cameras get another chance
  try {
    const { cams, mics } = await media.listDevices();
    dispatch({ type: "devices", devices: cams, mics });
  } catch (e) {
    dispatch({ type: "permError", name: e.name });
  }
}

// ?auto=N fills empty views with the first N cameras (handy for a fixed studio setup and for tests).
function autoFill() {
  const n = Number(new URLSearchParams(location.search).get("auto") || 0);
  const s = getState();
  if (!n || s.slots.some(Boolean)) return;
  s.devices.slice(0, Math.min(n, s.slots.length)).forEach((d, i) => dispatch({ type: "slot", i, id: d.id }));
}

async function onAllow() {
  try {
    await media.unlock();
  } catch (e) {
    dispatch({ type: "permError", name: e.name });
    return;
  }
  await refresh();
  autoFill();
}

async function onAllowMic() {
  try {
    await media.unlockMic();
  } catch (e) {
    dispatch({ type: "micStatus", status: { state: "error", name: e.name } });
    return;
  }
  await refresh();
}

async function onShare(i) {
  try {
    await media.shareScreen(i, dispatch);
  } catch (e) {
    const L = getState().lang;
    if (e.name === "InvalidStateError") dispatch({ type: "notice", text: t("share_click", L) }); // no click left to share with
    else if (e.name !== "NotAllowedError" && e.name !== "AbortError") dispatch({ type: "notice", text: `${t("error", L)}: ${e.name}` });
  }
}

// An error in words (strings.js err_<name>, else its name). AbortError = the folder chooser was closed without a folder
// (also after Chrome refused one with "contains system files"): say why nothing was saved and what to choose.
const showFolder = async () => dispatch({ type: "folder", name: (await folder.folder()).name });
const say = (e) => {
  const L = getState().lang;
  if (e.name === "AbortError") return dispatch({ type: "notice", text: t("folder_cancel", L) });
  const why = t(`err_${e.name}`, L);
  dispatch({ type: "notice", text: `${t("error", L)}: ${why === `err_${e.name}` ? e.name || e.message : why}` });
};

// What "Photos and video" has chosen right now: the views (with a picture), the sound. One choice for recording and
// for the 90-second memory.
function chosen(s) {
  const names = allNames(s);
  const views = activeSlots(s).filter((i) => s.recViews[i])
    .map((i) => ({ view: i + 1, id: s.slots[i], name: names[s.slots[i]], stream: media.getStream(s.slots[i]) }))
    .filter((v) => v.stream);
  const micStream = s.micStatus.state === "live" ? media.getMic() : null;
  const audio = micStream ? { name: micNames(s)[s.mic], stream: micStream } : null;
  return { views, audio, micStream };
}

let screenRec = null; // the whole-screen canvas stream while recording
async function onRecord() {
  const s = getState();
  if (s.rec) {
    dispatch({ type: "rec", rec: null, action: "stop" });
    try {
      const n = await rec.stop((recording) => logDocument({ recording }));
      dispatch({ type: "notice", text: t("saved", getState().lang, { n }) });
    } catch (e) {
      say(e);
    } finally {
      screenRec?.stop();
      screenRec = null;
    }
    return;
  }
  const { views, audio, micStream } = chosen(s);
  if (!views.length && !s.recScreen && !audio) return dispatch({ type: "notice", text: t("rec_nothing", s.lang) });
  try {
    let screen = null;
    if (s.recScreen) {
      screenRec = composite.stream(stage.scene);
      screen = { stream: new MediaStream([...screenRec.stream.getVideoTracks(), ...(micStream ? micStream.getAudioTracks() : [])]),
        width: screenRec.width, height: screenRec.height };
    }
    const r = await rec.start({ views, audio, screen });
    await showFolder();
    dispatch({ type: "rec", rec: { stamp: r.stamp, at: Date.now(), parts: { views: views.length, audio: !!audio, screen: !!screen } },
      action: "start", files: r.files.map((f) => f.file), notice: "" });
  } catch (e) {
    screenRec?.stop();
    screenRec = null;
    say(e);
  }
}

// ---- remember the last 90 seconds (memory.js) ----
// Turning it on asks for the folder first (needs this click), so a pedal or the gesture can save later without one.
let memScreen = null; // the whole-screen canvas stream the memory records, if chosen: {comp, micId, stream}
function stopMemScreen() {
  memScreen?.comp.stop();
  memScreen = null;
}
async function onMemory() {
  if (getState().memOn) {
    memory.stop();
    stopMemScreen();
    return dispatch({ type: "mem", on: false });
  }
  try {
    await showFolder();
  } catch (e) {
    return say(e);
  }
  memory.start();
  dispatch({ type: "mem", on: true });
}
// The countdown gesture only saves the memory, so turning it on turns the memory on first (folder asked the first time);
// if that is cancelled the gesture stays off. 9/12/2026: «bật cử chỉ thì có mặc định thâu 90s không?»
async function onGesture() {
  if (getState().gestureOn) return dispatch({ type: "gesture", on: false });
  if (!getState().memOn) await onMemory();
  if (getState().memOn) dispatch({ type: "gesture", on: true });
}
// The parts to remember, from the same choice as a recording (kept as long as their source is the same).
function memParts(s) {
  const { views, audio, micStream } = chosen(s);
  const out = views.map((v) => ({ key: `view${v.view}:${v.id}`, kind: "view", view: v.view, name: v.name, stream: v.stream }));
  if (audio) out.push({ key: `audio:${s.mic}`, kind: "audio", name: audio.name, stream: audio.stream });
  if (s.recScreen) {
    const micId = micStream?.getAudioTracks()[0]?.id || "";
    if (!memScreen || memScreen.micId !== micId) {
      stopMemScreen();
      const comp = composite.stream(stage.scene);
      memScreen = { comp, micId, stream: new MediaStream([...comp.stream.getVideoTracks(), ...(micStream ? micStream.getAudioTracks() : [])]) };
    }
    out.push({ key: "screen", kind: "screen", stream: memScreen.stream, frame: `${memScreen.comp.width}x${memScreen.comp.height}` });
  } else stopMemScreen();
  return out;
}
async function saveMemory({ at, via, gesture_from_ms = null }) {
  try {
    const c = await memory.save({ at, via, gesture_from_ms, logText: (clip) => logDocument({ clip }) });
    if (!c) return;
    const files = c.files.filter((f) => f.file).map((f) => f.file);
    dispatch({ type: "memSaved", at: ms(), via, seconds: c.seconds, files: [...files, c.log] });
  } catch (e) {
    dispatch({ type: "memSaved", at: ms(), via, error: e.name || "error" });
    say(e);
  }
}

// Snapshots: every frame is taken at the click (drawn at once), then the folder is asked for (first time), then saved.
async function saveSnaps(kind, takes) {
  const at = ms();
  try {
    await showFolder();
    const st = folder.stamp();
    const files = [];
    for (const { parts, blob } of takes) {
      const b = await blob;
      if (!b) continue;
      const name = folder.fileName(st, ["snap", ...parts], "png");
      await folder.save(name, b);
      files.push(name);
    }
    dispatch({ type: "snap", kind, taken_ms: at, files, notice: t("snapped", getState().lang, { n: files.length }) });
  } catch (e) {
    say(e);
  }
}
function onSnapViews() {
  const s = getState();
  const names = allNames(s);
  saveSnaps("views", activeSlots(s).map((i) => ({ parts: [`view${i + 1}`, names[s.slots[i]]], blob: stage.frame(i) })));
}
function onSnapScreen() {
  saveSnaps("screen", [{ parts: ["screen"], blob: composite.snapshot(stage.scene()) }]);
}

function onExportLog() {
  const a = document.createElement("a"); // not inserted in the page: a one-off download link
  a.href = URL.createObjectURL(new Blob([logDocument()], { type: "application/json" }));
  a.download = `${APP.slug}_log_${folder.stamp()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// Connect a phone to view i (phone-link.js). Its answer code is read from every view on screen (qr-scan.js); an
// extra camera is read only when no view shows a camera of this computer (every view a phone, or none yet): then the
// first camera. Pasting always works.
function onPhone(i) {
  const s = getState();
  const localShown = s.slots.some((id) => s.devices.some((d) => d.id === id));
  phoneLink.startPairing(i, qrScan.can() && !localShown ? s.devices[0]?.id ?? null : null);
}

const root = document.getElementById("app");
let stageRef = null;
const panel = buildPanel(root, {
  dispatch, getState, onAllow, onAllowMic, onShare, onRecord, onExportLog, onSnapViews, onSnapScreen,
  onMemory, onGesture, memInfo: memory.info, onMemSave: () => dispatch({ type: "memSave", via: "button", at: ms() }),
  // the countdown gesture, per view: why it is not seen yet (gesture.js explain) and how bright the picture is
  gestureNow: () => (getState().gestureOn && stageRef ? gesture.now(ms()).map((x) => ({ ...x, light: stageRef.brightness(x.i) })) : []),
  stageAspect: () => (stageRef ? stageRef.aspect() : 16 / 10), // the stage is built just below
  viewAspects: () => (stageRef ? stageRef.viewAspects() : {}), // each view's picture shape, for the menu's pictures
  onPhone, onPairAnswer: phoneLink.acceptAnswer, onPairCancel: phoneLink.cancelPairing, getScanStream: qrScan.stream, canScan: qrScan.can,
  canRecord: rec.canRecord(), canSave: folder.canSave(), getMic: media.getMic,
  onReopen: (id) => media.reopen(id, getState(), dispatch),
});
// The countdown gesture (gesture.js): followed over every detection result; its ring is drawn on the views.
const gesture = tracker(GESTURES[0]);
const stage = buildStage(root, { dispatch, getState, getStream: media.getStream, onShape: () => panel.update(getState()),
  getCue: (i) => (getState().gestureOn ? gesture.cue(i, ms()) : null) });
stageRef = stage;
phoneLink.init({ dispatch, getState, line: (l) => { rec.links(l); memory.line("links", l); } });
bindKeys(getState, dispatch);

// Pose detection follows state: the engine (pose.js) runs while poseOn and loads the chosen model itself.
// Hands: Holistic finds them itself; YOLO needs the separate hand model, loaded once when hands are first wanted.
let poseRunning = false;
let handsLoading = false;
async function syncHands(s) {
  Object.assign(pose.opts, { minConf: s.poseMinConf, hands: s.handsOn, detector: s.detector });
  if (!s.handsOn || s.detector !== "yolo" || handsLoading || s.handStatus.state === "ready") return;
  handsLoading = true;
  dispatch({ type: "handStatus", status: { state: "loading" } });
  try {
    dispatch({ type: "handStatus", status: { state: "ready", delegate: await hands.load() } });
  } catch (e) {
    dispatch({ type: "handStatus", status: { state: "error", name: e.message || e.name } });
  } finally {
    handsLoading = false;
  }
}
// Every detected frame: to the raw skeleton file while recording, to the memory while it is on, to the gesture.
function onPoseResult(r) {
  const s = getState();
  if (rec.active() || memory.isOn()) {
    const line = skeletonLog.line(r, allNames(s)[s.slots[r.i]] || null);
    rec.skeleton(line);
    memory.line("skeleton", line);
  }
  if (!s.gestureOn) return;
  const g = gesture.feed(r.i, r.ms, r.people, s.poseMinConf);
  if (g.fire) dispatch({ type: "memSave", via: "gesture", at: g.at, gesture_from_ms: g.start });
}
function syncPose(s) {
  if (s.poseOn && !poseRunning) {
    poseRunning = true;
    pose.start({
      getTargets: stage.poseTargets,
      draw: stage.drawPose,
      onStatus: (st) => { if (getState().poseOn) dispatch({ type: "poseStatus", status: st }); },
      onResult: onPoseResult,
    });
  } else if (!s.poseOn && poseRunning) {
    pose.stop();
    poseRunning = false;
    stage.clearPose();
  }
}

subscribe((s, action) => {
  panel.update(s);
  stage.update(s);
  queueMicrotask(() => {
    const now = getState();
    media.reconcile(now, dispatch); // after the current dispatch finishes
    qrScan.sync({ active: now.pairing?.step === "wait", deviceId: now.pairing?.scan ?? null, views: stage.videos,
      onText: phoneLink.acceptAnswer, onChange: () => panel.update(getState()) });
    if (action.type === "camSet") media.syncCamera(action.id, now.camSettings[action.id], dispatch);
    if (action.type === "camReset") media.syncCamera(action.id, null, dispatch, true);
    syncHands(now); // keeps pose.opts in line with state first
    if (["pose", "hands", "angles", "angleSel", "gesture"].includes(action.type)) syncPose(now);
    if (now.memOn) memory.sync(memParts(now)); // the chosen parts, their sources
    if (action.type === "memSave" && now.memOn && now.memSaving) saveMemory(action);
    if (action.type === "gesture" && !now.gestureOn) gesture.reset();
    if (action.type === "detector") stage.clearPose(); // old model's drawings
  });
});
panel.update(getState());
stage.update(getState());

navigator.mediaDevices.addEventListener("devicechange", refresh);
(async () => {
  await refresh(); // names are visible only if permission was given before
  if (getState().devices.some((d) => d.label)) autoFill();
  else if (new URLSearchParams(location.search).get("auto")) await onAllow(); // fixed studio setup: ask at once
  if (new URLSearchParams(location.search).get("pose")) dispatch({ type: "pose", on: true }); // ?pose=1 (tests)
  if (new URLSearchParams(location.search).get("hands")) dispatch({ type: "hands", on: true }); // ?hands=1 (tests)
})();
