// The one state object and its one writer path (dispatch → reduce). Components subscribe; nothing else mutates state.
// The event log is DERIVED from the action stream: every action in LOGGED appends one entry with a snapshot
// of what the player sees after it (layout, large view, screen on/off, mirror, display adjustments, pose overlay).
import { MAX_VIEWS, LAYOUTS, RESOLUTIONS, activeSlots, effectiveFocus } from "./layouts.js";
import { VIEW_FILTERS, CAM_CONTROLS, defaultAdjust } from "./controls.js";
import { allNames, isShare, shownMirrored } from "./names.js";
import { DETECTORS } from "./detectors.js";
import { APP } from "./brand.js";

const SAVE_KEY = `${APP.slug}.v1`;
const KEEP = ["lang", "slots", "layout", "focus", "mirror", "res", "sideOpen", "adjust", "camSettings", "poseMinConf", "detector"]; // remembered
const LOGGED = new Set(["slot", "pick", "layout", "mirror", "screen", "res", "present", "rec", "adjust", "camSet", "camReset", "pose", "share", "unshare", "hands", "poseConf", "detector"]);

const initial = {
  lang: "vi",
  devices: [], // [{id, label}]
  permError: null,
  slots: Array(MAX_VIEWS).fill(null), // deviceId per view, max 4
  layout: "grid",
  focus: 0,
  mirror: Array(MAX_VIEWS).fill(true),
  adjust: Array.from({ length: MAX_VIEWS }, defaultAdjust), // display-only brightness/contrast per view
  camSettings: {}, // deviceId → {control: value}, re-applied whenever that camera opens
  caps: {}, // deviceId → [{id, kind, min, max, step, options, value}] reported by the camera
  shares: {}, // "screen:…" id → {kind: monitor|window|browser, n, label} of a shared screen/window (never saved: sharing must be re-chosen)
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
  rec: null, // {stamp, at, n} while recording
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
    if (Array.isArray(saved.slots) && saved.slots.length === MAX_VIEWS) s.slots = saved.slots.map((x) => (x && !isShare(x) ? x : null));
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
  } catch { /* nothing saved yet */ }
  return s;
}

let state = load();
const subs = new Set();
const t0 = performance.now();

export const getState = () => state;
export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

function reduce(s, a) {
  switch (a.type) {
    case "devices":
      return { ...s, devices: a.devices, permError: null };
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
    case "share": { // a new shared screen/window, placed in view i in the same step (so it is never orphaned)
      const slots = s.slots.map((d) => (d === a.id ? null : d));
      slots[a.i] = a.id;
      return { ...s, shares: { ...s.shares, [a.id]: a.share }, slots };
    }
    case "unshare": {
      const shares = { ...s.shares };
      delete shares[a.id];
      return { ...s, shares, slots: s.slots.map((d) => (d === a.id ? null : d)) };
    }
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
      ms: Math.round(performance.now() - t0), // same clock as the recordings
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
