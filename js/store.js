// The one state object and its one writer path (dispatch → reduce). Components subscribe; nothing else mutates state.
// The event log is DERIVED from the action stream: every action in LOGGED appends one entry with a snapshot
// of what the player sees after it (layout, large view, screen on/off, mirror, display adjustments, pose overlay,
// skeleton colours), timed on the session clock (clock.js).
import { MAX_VIEWS, LAYOUTS, RESOLUTIONS, activeSlots, effectiveFocus } from "./layouts.js";
import { VIEW_FILTERS, CAM_CONTROLS, defaultAdjust } from "./controls.js";
import { allNames, isExtra, shownMirrored } from "./names.js";
import { DETECTORS } from "./detectors.js";
import { APP } from "./brand.js";
import { PALETTES } from "./palettes.js";
import { ms } from "./clock.js";
import { ANGLE_IDS, DEFAULT_ANGLES, needsHands } from "./angles.js";

const SAVE_KEY = `${APP.slug}.v1`;
const KEEP = ["lang", "slots", "layout", "focus", "mirror", "res", "sideOpen", "adjust", "camSettings", "poseMinConf", "detector",
  "mic", "recViews", "recScreen", "palette", "anglesOn", "angleSel", "angleViews", "secClosed", "memKey"]; // remembered
const LOGGED = new Set(["slot", "pick", "layout", "mirror", "screen", "res", "present", "rec", "adjust", "camSet", "camReset", "pose",
  "addSource", "dropSource", "sourceInfo", "hands", "poseConf", "detector", "mic", "palette", "snap", "angles", "angleSel", "angleView",
  "mem", "memSave", "memSaved", "memKey", "gesture"]);

const initial = {
  lang: "vi",
  devices: [], // cameras [{id, label}]
  seen: {}, // cameras plugged in at some moment since the page opened: id → label (not saved; layouts.js activeSlots)
  mics: [], // microphones [{id, label}]
  mic: null, // chosen microphone's deviceId (null = no sound recorded)
  micStatus: { state: "off" }, // {state: "off"|"opening"|"live"|"error", rate, ch, on: [processing Chrome left on], name}
  permError: null,
  slots: Array(MAX_VIEWS).fill(null), // deviceId per view, max 4
  layout: "grid",
  focus: 0,
  mirror: Array(MAX_VIEWS).fill(true),
  adjust: Array.from({ length: MAX_VIEWS }, defaultAdjust), // display-only brightness/contrast per view
  camSettings: {}, // deviceId → {control: value}, re-applied whenever that camera opens
  caps: {}, // deviceId → [{id, kind, min, max, step, options, value}] reported by the camera
  extras: {}, // sources that are not plugged-in cameras (sources.js): id → {kind: "screen"|"phone", n, label, …}; never saved (they must be connected again)
  screenOn: true,
  res: "1280x720",
  status: {}, // deviceId → {state: "opening"|"live"|"error", w, h, fps, name}
  presenting: false,
  sideOpen: true,
  poseOn: false,
  pose: { state: "off" }, // {state: "off"|"loading"|"wait"|"live"|"error", ep, fps, views, hands, name}
  poseMinConf: 0.5, // keypoint confidence needed to draw a point (and to look for a hand at a wrist)
  detector: "yolo", // which model (detectors.js): "yolo" = YOLO11 + MediaPipe hands, "holistic" = MediaPipe Holistic
  handsOn: false, // show 21-point hands; turning it on turns detection on
  handStatus: { state: "off" }, // {state: "off"|"loading"|"ready"|"error", delegate, name}
  recViews: Array(MAX_VIEWS).fill(true), // which views are recorded (when they have a source)
  recScreen: false, // also record the whole screen (the grid as seen) as one video
  palette: "logo", // skeleton colours (palettes.js)
  anglesOn: false, // show joint angles (degrees) on the views; needs detection (turned on with it)
  angleSel: DEFAULT_ANGLES.slice(), // which angles (angles.js ids)
  angleViews: Array(MAX_VIEWS).fill(true), // which views show them
  secClosed: [], // menu sections folded away (panel.js SECTIONS ids)
  folderName: null, // name of the folder recordings and snapshots go to, once chosen (never saved: Chrome asks again after a reload)
  pairing: null, // while a phone is being connected (phone-link.js): {i, step: making|wait|connecting|link|error, url, local, err, scan}; never saved
  rec: null, // {stamp, at, parts: {views, audio, screen}} while recording
  // "remember the last 90 seconds" (memory.js): what is kept lives there, not here (it changes many times a second)
  memOn: false, // never saved: turning it on asks for the folder (Chrome needs a click for that after a reload)
  memSaving: false,
  memLast: null, // the last signal: {ms, via, off} (memory was off) or {ms, via, seconds, files, error}
  memKey: "l", // the save key (a pedal is a keyboard: "Use a pedal…" learns the key it sends)
  memLearn: null, // while learning the key: {taken: null | key already used by the app}
  gestureOn: false, // the countdown gesture (gesture.js) saves the memory, so it is on only while memOn is (main.js
  // onGesture turns the memory on with it; "mem" off turns it off); needs the skeleton detection. Not remembered: the
  // memory starts off on every page load (it needs a click for the folder)
  notice: "",
  log: [],
};

function load() {
  const s = { ...initial };
  try {
    // settings saved under the old name are read once if nothing is saved under the new one
    const raw = localStorage.getItem(SAVE_KEY) ?? APP.oldSaveKeys.map((k) => localStorage.getItem(k)).find((x) => x != null);
    const saved = JSON.parse(raw || "{}");
    if (saved.lang === "en" || saved.lang === "vi") s.lang = saved.lang;
    if (Array.isArray(saved.slots) && saved.slots.length === MAX_VIEWS) s.slots = saved.slots.map((x) => (x && !isExtra(x) ? x : null));
    if (LAYOUTS.some((l) => l.id === saved.layout)) s.layout = saved.layout;
    if (Number.isInteger(saved.focus) && saved.focus >= 0 && saved.focus < MAX_VIEWS) s.focus = saved.focus;
    if (Array.isArray(saved.mirror) && saved.mirror.length === MAX_VIEWS) s.mirror = saved.mirror.map(Boolean);
    if (RESOLUTIONS.includes(saved.res)) s.res = saved.res;
    if (typeof saved.sideOpen === "boolean") s.sideOpen = saved.sideOpen;
    if (Array.isArray(saved.adjust) && saved.adjust.length === MAX_VIEWS) {
      s.adjust = saved.adjust.map((a) => Object.fromEntries(VIEW_FILTERS.map((f) => {
        const v = Number(a?.[f.id]);
        return [f.id, Number.isFinite(v) && v >= f.min && v <= f.max ? v : f.def];
      })));
    }
    if (saved.camSettings && typeof saved.camSettings === "object") s.camSettings = saved.camSettings;
    if (DETECTORS.some((d) => d.id === saved.detector)) s.detector = saved.detector;
    if (Number.isFinite(saved.poseMinConf) && saved.poseMinConf >= 0.1 && saved.poseMinConf <= 0.9) s.poseMinConf = saved.poseMinConf;
    if (typeof saved.mic === "string" && saved.mic) s.mic = saved.mic;
    if (Array.isArray(saved.recViews) && saved.recViews.length === MAX_VIEWS) s.recViews = saved.recViews.map(Boolean);
    if (typeof saved.recScreen === "boolean") s.recScreen = saved.recScreen;
    if (PALETTES.some((p) => p.id === saved.palette)) s.palette = saved.palette;
    if (typeof saved.anglesOn === "boolean") s.anglesOn = saved.anglesOn;
    if (Array.isArray(saved.angleSel)) s.angleSel = saved.angleSel.filter((id) => ANGLE_IDS.has(id));
    if (Array.isArray(saved.angleViews) && saved.angleViews.length === MAX_VIEWS) s.angleViews = saved.angleViews.map(Boolean);
    if (Array.isArray(saved.secClosed)) s.secClosed = saved.secClosed.filter((x) => typeof x === "string");
    if (typeof saved.memKey === "string" && saved.memKey.length >= 1 && saved.memKey.length <= 20) s.memKey = saved.memKey;
  } catch { /* nothing saved yet */ }
  return s;
}

let state = load();
const subs = new Set();

export const getState = () => state;
export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

// Detection on (and the hand model too, if asked): what angles and hands need.
const withPose = (s, hands) => ({ ...s, poseOn: true, handsOn: s.handsOn || hands, pose: s.poseOn ? s.pose : { state: "loading" } });

function reduce(s, a) {
  switch (a.type) {
    case "devices":
      return { ...s, devices: a.devices, mics: a.mics ?? s.mics, permError: null,
        seen: { ...s.seen, ...Object.fromEntries(a.devices.filter((d) => d.id).map((d) => [d.id, d.label])) } };
    case "mic":
      return s.mic === (a.id || null) ? s : { ...s, mic: a.id || null };
    case "micStatus":
      return { ...s, micStatus: a.status };
    case "recView": {
      const recViews = s.recViews.slice();
      recViews[a.i] = !recViews[a.i];
      return { ...s, recViews };
    }
    case "recScreen":
      return s.recScreen === a.on ? s : { ...s, recScreen: a.on };
    case "palette":
      return s.palette === a.id ? s : { ...s, palette: a.id };
    case "angles": { // on: detection on too (and hands, if a finger or wrist angle is chosen)
      if (s.anglesOn === a.on) return s;
      const next = { ...s, anglesOn: a.on };
      return a.on ? withPose(next, needsHands(s.angleSel)) : next;
    }
    case "angleSel": { // a.id = toggle one angle (choosing one also turns angles on); a.ids = a whole set (presets)
      const adding = a.id && !s.angleSel.includes(a.id);
      const angleSel = a.ids ? a.ids.filter((id) => ANGLE_IDS.has(id)) : adding ? [...s.angleSel, a.id] : s.angleSel.filter((x) => x !== a.id);
      const on = s.anglesOn || adding || (a.ids && a.ids.length > 0);
      const next = { ...s, angleSel, anglesOn: on };
      return on ? withPose(next, needsHands(angleSel)) : next;
    }
    case "angleView": {
      const angleViews = s.angleViews.slice();
      angleViews[a.i] = !angleViews[a.i];
      return { ...s, angleViews };
    }
    case "secToggle":
      return { ...s, secClosed: s.secClosed.includes(a.id) ? s.secClosed.filter((x) => x !== a.id) : [...s.secClosed, a.id] };
    case "folder":
      return s.folderName === a.name ? s : { ...s, folderName: a.name };
    case "snap": // snapshots saved: logged with their file names
      return { ...s, notice: a.notice ?? s.notice };
    case "permError":
      return { ...s, permError: a.name };
    case "slot": {
      const slots = s.slots.slice();
      slots[a.i] = a.id || null;
      if (a.id) slots.forEach((d, j) => { if (j !== a.i && d === a.id) slots[j] = null; }); // one camera, one view
      return { ...s, slots };
    }
    case "pick": { // click or key 1–4: enlarge a view; on the large view, go back to the grid
      if (!s.slots[a.i]) return s;
      const f = effectiveFocus(s);
      if (s.layout === "grid" || s.layout === "row") return { ...s, focus: a.i, layout: "focus" };
      if (s.layout === "focus") return a.i === f ? { ...s, layout: "grid" } : { ...s, focus: a.i };
      return { ...s, focus: a.i }; // single
    }
    case "layout":
      return s.layout === a.id ? s : { ...s, layout: a.id };
    case "mirror": {
      const mirror = s.mirror.slice();
      mirror[a.i] = !mirror[a.i];
      return { ...s, mirror };
    }
    case "adjust": {
      const adjust = s.adjust.slice();
      adjust[a.i] = { ...adjust[a.i], [a.id]: a.value };
      return { ...s, adjust };
    }
    case "camSet": { // remember the camera setting; media.js applies it to the camera
      const spec = CAM_CONTROLS.find((c) => c.id === a.control);
      const cur = { ...(s.camSettings[a.id] || {}), [a.control]: a.value };
      if (spec?.mode) cur[spec.mode] = "manual";
      return { ...s, camSettings: { ...s.camSettings, [a.id]: cur } };
    }
    case "camReset": {
      const camSettings = { ...s.camSettings };
      delete camSettings[a.id];
      return { ...s, camSettings };
    }
    case "addSource": { // a new shared screen or phone, placed in view i in the same step (so it is never orphaned)
      const slots = s.slots.map((d) => (d === a.id ? null : d));
      slots[a.i] = a.id;
      return { ...s, extras: { ...s.extras, [a.id]: a.source }, slots };
    }
    case "dropSource": { // it stopped (sharing ended, phone gone) or no view shows it any more
      if (!s.extras[a.id]) return s;
      const extras = { ...s.extras };
      delete extras[a.id];
      return { ...s, extras, slots: s.slots.map((d) => (d === a.id ? null : d)) };
    }
    case "sourceInfo": // a source tells more about itself (a phone: which of its cameras, what it gives)
      return s.extras[a.id] ? { ...s, extras: { ...s.extras, [a.id]: { ...s.extras[a.id], ...a.info } } } : s;
    case "pairing": { // null = no phone being connected; otherwise merged into the current one for the same view
      if (a.pairing === null) return s.pairing ? { ...s, pairing: null } : s;
      const base = s.pairing && s.pairing.i === a.pairing.i ? s.pairing : {};
      return { ...s, pairing: { ...base, ...a.pairing } };
    }
    case "pairScan":
      return s.pairing ? { ...s, pairing: { ...s.pairing, scan: a.id } } : s;
    case "caps":
      return { ...s, caps: { ...s.caps, [a.id]: a.caps } };
    case "screen":
      return s.screenOn === a.on ? s : { ...s, screenOn: a.on };
    case "res":
      return s.res === a.res ? s : { ...s, res: a.res };
    case "status":
      return { ...s, status: { ...s.status, [a.id]: a.status } };
    case "lang":
      return { ...s, lang: a.lang };
    case "present":
      return s.presenting === a.on ? s : { ...s, presenting: a.on };
    case "side":
      return s.sideOpen === a.open ? s : { ...s, sideOpen: a.open };
    case "pose": // turning YOLO off also turns hands off (hands are found from YOLO's wrists)
      return s.poseOn === a.on ? s : { ...s, poseOn: a.on, pose: a.on ? { state: "loading" } : { state: "off" }, handsOn: a.on && s.handsOn };
    case "hands": // turning hands on also turns YOLO on
      return s.handsOn === a.on ? s : { ...s, handsOn: a.on, poseOn: s.poseOn || a.on, pose: s.poseOn || !a.on ? s.pose : { state: "loading" } };
    case "detector":
      return s.detector === a.id ? s : { ...s, detector: a.id, pose: s.poseOn ? { state: "loading" } : s.pose };
    case "handStatus":
      return { ...s, handStatus: a.status };
    case "poseConf":
      return { ...s, poseMinConf: a.value };
    case "poseStatus":
      return { ...s, pose: a.status };
    case "rec":
      return { ...s, rec: a.rec, notice: a.notice ?? s.notice };
    case "notice":
      return { ...s, notice: a.text };
    case "mem": // off: the gesture too (it has nothing left to save; 9/12/2026)
      return s.memOn === a.on ? s : { ...s, memOn: a.on, memSaving: a.on && s.memSaving, gestureOn: a.on && s.gestureOn };
    case "memSave": // a signal (key, pedal, button, gesture): saved if memory is on; while a save runs, one more is ignored
      if (!s.memOn) return { ...s, memLast: { ms: a.at, via: a.via, off: true } };
      return s.memSaving ? s : { ...s, memSaving: true };
    case "memSaved":
      return { ...s, memSaving: false, memLast: { ms: a.at, via: a.via, seconds: a.seconds ?? null, files: a.files?.length ?? 0, error: a.error ?? null } };
    case "memLearn":
      return { ...s, memLearn: a.on ? { taken: a.taken ?? null } : null };
    case "memKey":
      return { ...s, memKey: a.key, memLearn: null };
    case "gesture": // on: the skeleton detection on too (the gesture is seen by it)
      if (s.gestureOn === a.on) return s;
      return a.on ? withPose({ ...s, gestureOn: true }, false) : { ...s, gestureOn: false };
    default:
      return s;
  }
}

// What the player sees right now (used for every log entry).
export function viewSnapshot(s) {
  const names = allNames(s);
  const act = activeSlots(s);
  const f = effectiveFocus(s);
  const shown = s.layout === "single" ? [f] : act;
  return {
    layout: s.layout,
    large: s.layout === "focus" || s.layout === "single" ? f + 1 : null,
    screenOn: s.screenOn,
    poseOverlay: s.poseOn,
    handsOverlay: s.handsOn,
    detector: s.detector,
    poseMinConf: s.poseMinConf,
    palette: s.palette,
    angles: s.anglesOn ? { shown: s.angleSel, views: s.angleViews.flatMap((on, i) => (on ? [i + 1] : [])) } : null,
    views: shown.map((i) => ({
      view: i + 1,
      camera: names[s.slots[i]] || s.slots[i],
      mirror: shownMirrored(s, i),
      display: s.adjust[i],
      camera_settings: s.camSettings[s.slots[i]] || {},
    })),
  };
}

export function dispatch(action) {
  const next = reduce(state, action);
  if (next === state) return;
  if (LOGGED.has(action.type) && !action.preview) { // preview = a slider still being dragged: not logged
    const { type, ...detail } = action;
    next.log = [...state.log, {
      t: new Date().toISOString(),
      ms: ms(), // the session clock: same as every recorded file's start_ms and the skeleton file
      type,
      ...detail,
      view: viewSnapshot(next),
    }];
  }
  state = next;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(Object.fromEntries(KEEP.map((k) => [k, state[k]]))));
  } catch { /* private mode: nothing to remember */ }
  subs.forEach((fn) => fn(state, action));
}
