// Keyboard registry: a new shortcut = a new entry here (and its words in strings.js "keys").
import { MAX_VIEWS, LAYOUTS, effectiveFocus } from "./layouts.js";
import { DETECTORS } from "./detectors.js";

const KEYS = [
  ...Array.from({ length: MAX_VIEWS }, (_, i) => [String(i + 1), () => ({ type: "pick", i })]),
  ...LAYOUTS.map((L) => [L.hotkey, () => ({ type: "layout", id: L.id })]),
  ["b", (s) => ({ type: "screen", on: !s.screenOn })],
  ["m", (s) => ({ type: "mirror", i: effectiveFocus(s) })],
  ["y", (s) => ({ type: "pose", on: !s.poseOn })],
  ["t", (s) => ({ type: "hands", on: !s.handsOn })],
  ["a", (s) => ({ type: "angles", on: !s.anglesOn })],
  ["d", (s) => ({ type: "detector", id: DETECTORS[(DETECTORS.findIndex((d) => d.id === s.detector) + 1) % DETECTORS.length].id })],
  ["h", (s) => ({ type: "side", open: !s.sideOpen })],
  ["p", (s) => ({ type: "present", on: !s.presenting })],
  ["escape", () => ({ type: "present", on: false })],
];
const MAP = new Map(KEYS);

export function bindKeys(getState, dispatch) {
  document.addEventListener("keydown", (e) => {
    const tgt = e.target instanceof Element ? e.target : null;
    if (tgt?.closest("select, input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
    const make = MAP.get(e.key.toLowerCase());
    if (!make) return;
    dispatch(make(getState()));
    e.preventDefault();
  });
}
