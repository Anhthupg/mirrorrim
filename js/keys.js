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

// Typing text (the phone code box): keys are letters there, never commands.
const typing = (t) => !!t && (t.closest("textarea") || (t.matches("input") && !["range", "checkbox", "radio", "button"].includes(t.type)));

export function bindKeys(getState, dispatch) {
  // The save key works wherever the focus is, except while typing text: after choosing in a list or dragging a slider
  // the focus stays there, and a pedal's → or Page Down would otherwise move that list or slider instead of saving
  // (9/12/2026, found while answering «pedal bluetooth nào?»). Space on a focused button or box clicks it on key UP, so
  // that is held back too.
  document.addEventListener("keyup", (e) => {
    const tgt = e.target instanceof Element ? e.target : null;
    if (!typing(tgt) && !getState().memLearn && e.key.toLowerCase() === getState().memKey) e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    const tgt = e.target instanceof Element ? e.target : null;
    if (typing(tgt) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (["shift", "control", "alt", "meta", "capslock"].includes(k)) return;
    const s = getState();
    const inControl = !!tgt?.closest("select, input"); // a list, slider or box has the focus: only the save key acts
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
    if (!make || inControl) return;
    dispatch(make(s));
    e.preventDefault();
  });
}
