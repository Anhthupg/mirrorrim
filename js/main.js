// Wiring: store ↔ components ↔ side effects (cameras, screen sharing, recording, pose). Nothing here renders by hand.
import { dispatch, subscribe, getState, viewSnapshot } from "./store.js";
import * as media from "./media.js";
import * as rec from "./recorder.js";
import * as pose from "./pose.js";
import * as hands from "./hands.js";
import { buildPanel } from "./panel.js";
import { buildStage } from "./stage.js";
import { bindKeys } from "./keys.js";
import { activeSlots } from "./layouts.js";
import { allNames } from "./names.js";
import { APP } from "./brand.js";
import { t } from "./strings.js";

const pageStart = new Date().toISOString();

function logDocument() {
  const s = getState();
  const names = allNames(s);
  return JSON.stringify({
    app: APP.name,
    page_opened: pageStart,
    saved: new Date().toISOString(),
    note: "ms = milliseconds since the page opened (same clock for all views and recordings)",
    sources: [...s.devices.map((d) => ({ name: names[d.id], label: d.label })),
      ...Object.keys(s.shares).map((id) => ({ name: names[id], label: s.shares[id].label, surface: s.shares[id].kind, shared_screen: true }))],
    now: viewSnapshot(s),
    entries: s.log,
  }, null, 1);
}

async function refresh() {
  media.clearFailed(); // a replug or a new device list: failed cameras get another chance
  try {
    dispatch({ type: "devices", devices: await media.listCameras() });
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

async function onShare(i) {
  try {
    await media.shareScreen(i, dispatch);
  } catch (e) {
    const L = getState().lang;
    if (e.name === "InvalidStateError") dispatch({ type: "notice", text: t("share_click", L) }); // no click left to share with
    else if (e.name !== "NotAllowedError" && e.name !== "AbortError") dispatch({ type: "notice", text: `${t("error", L)}: ${e.name}` });
  }
}

async function onRecord() {
  const s = getState();
  if (s.rec) {
    const stamp = s.rec.stamp;
    dispatch({ type: "rec", rec: null, action: "stop" });
    const n = await rec.stop(stamp, logDocument());
    dispatch({ type: "notice", text: t("saved", getState().lang, { n }) });
    return;
  }
  const names = allNames(s);
  const views = activeSlots(s)
    .map((i) => ({ view: i + 1, name: names[s.slots[i]], stream: media.getStream(s.slots[i]) }))
    .filter((v) => v.stream);
  if (!views.length) return;
  try {
    const r = await rec.start(views);
    dispatch({ type: "rec", rec: { stamp: r.stamp, at: Date.now(), n: r.n }, action: "start", notice: "" });
  } catch (e) {
    if (e.name !== "AbortError") dispatch({ type: "notice", text: `${t("error", s.lang)}: ${e.name}` });
  }
}

function onExportLog() {
  const a = document.createElement("a"); // not inserted in the page: a one-off download link
  a.href = URL.createObjectURL(new Blob([logDocument()], { type: "application/json" }));
  a.download = `${APP.slug}_log_${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const root = document.getElementById("app");
const panel = buildPanel(root, {
  dispatch, getState, onAllow, onShare, onRecord, onExportLog, canRecord: rec.canRecord(),
  onReopen: (id) => media.reopen(id, getState(), dispatch),
});
const stage = buildStage(root, { dispatch, getState, getStream: media.getStream });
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
function syncPose(s) {
  if (s.poseOn && !poseRunning) {
    poseRunning = true;
    pose.start({
      getTargets: stage.poseTargets,
      draw: stage.drawPose,
      onStatus: (st) => { if (getState().poseOn) dispatch({ type: "poseStatus", status: st }); },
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
    if (action.type === "camSet") media.syncCamera(action.id, now.camSettings[action.id], dispatch);
    if (action.type === "camReset") media.syncCamera(action.id, null, dispatch, true);
    syncHands(now); // keeps pose.opts in line with state first
    if (action.type === "pose" || action.type === "hands") syncPose(now);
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
