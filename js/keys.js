// Keyboard registry: a new shortcut = a new entry here (and its words in strings.js "keys").
// The save key of "remember the last 90 seconds" (memory.js) is not fixed: it is state.memKey ("l" at first), because a
// page-turning pedal is a keyboard that sends a key of its own (an arrow, Page Down, Space…). "Use a pedal…" in the menu
// turns on learning: the next key pressed becomes the save key, unless the app already uses it.
import { MAX_VIEWS, LAYOUTS, effectiveFocus } from "./layouts.js";
import { DETECTORS } from "./detectors.js";
import { ms } from "./clock.js";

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

// Keys with no letter of their own, in words a person reads (a pedal's key is shown like this).
const NAMED = { " ": "Space", arrowright: "→", arrowleft: "←", arrowup: "↑", arrowdown: "↓", pagedown: "Page Down", pageup: "Page Up",
  enter: "Enter", tab: "Tab", backspace: "⌫", home: "Home", end: "End" };
export const keyLabel = (k) => NAMED[k] ?? (k.length === 1 ? k.toUpperCase() : k);

export function bindKeys(getState, dispatch) {
  document.addEventListener("keydown", (e) => {
    const tgt = e.target instanceof Element ? e.target : null;
    if (tgt?.closest("select, input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (["shift", "control", "alt", "meta", "capslock"].includes(k)) return;
    const s = getState();
    if (s.memLearn) { // the next key becomes the save key (Escape cancels)
      e.preventDefault();
      if (e.repeat) return;
      if (k === "escape") return dispatch({ type: "memLearn", on: false });
      if (MAP.has(k)) return dispatch({ type: "memLearn", on: true, taken: k });
      return dispatch({ type: "memKey", key: k });
    }
    if (k === s.memKey) {
      e.preventDefault();
      if (!e.repeat) dispatch({ type: "memSave", via: "key", key: keyLabel(k), at: ms() }); // a held pedal saves once
      return;
    }
    const make = MAP.get(k);
    if (!make) return;
    dispatch(make(s));
    e.preventDefault();
  });
}
