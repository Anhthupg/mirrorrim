// Layout and resolution registries. A new layout = a new entry in LAYOUTS plus a branch in arrange();
// the stage builds its grid from arrange(), never by hand.
export const MAX_VIEWS = 4;

export const LAYOUTS = [
  { id: "grid", key: "layout_grid", hotkey: "g" },
  { id: "focus", key: "layout_focus", hotkey: "f" },
  { id: "single", key: "layout_single", hotkey: "s" },
  { id: "row", key: "layout_row", hotkey: "r" },
];

export const RESOLUTIONS = ["640x480", "1280x720", "1920x1080"];

// Slots (0..3) that have a camera chosen, in slot order.
export function activeSlots(state) {
  return state.slots.map((id, i) => (id ? i : -1)).filter((i) => i >= 0);
}

// The slot shown large: the chosen focus if it has a camera, else the first active slot.
export function effectiveFocus(state) {
  const act = activeSlots(state);
  return act.includes(state.focus) ? state.focus : (act[0] ?? 0);
}

// Grid columns that make each picture as LARGE as possible in a W × H stage (pictures of the given aspect).
// E.g. two 16:9 cameras on a wide screen are stacked when that makes them bigger than side by side.
export function bestCols(n, W, H, aspect = 16 / 9) {
  let best = 1;
  let bestH = 0;
  for (let c = 1; c <= n; c++) {
    const h = Math.min(W / c / aspect, H / Math.ceil(n / c));
    if (h > bestH + 0.5) { best = c; bestH = h; }
  }
  return best;
}

// Grid template + grid-area ("row-start / col-start / row-end / col-end") for each visible slot.
// fit = {W, H, aspect} of the stage and the pictures, used by the grid to pick its number of columns.
export function arrange(layout, act, focus, fit = null) {
  const place = {};
  const n = act.length;
  if (!n) return { cols: "1fr", rows: "1fr", place };
  if (layout === "single" || n === 1) {
    place[focus] = "1 / 1 / 2 / 2";
    return { cols: "1fr", rows: "1fr", place };
  }
  if (layout === "focus") {
    const others = act.filter((s) => s !== focus);
    place[focus] = `1 / 1 / ${others.length + 1} / 2`;
    others.forEach((s, i) => { place[s] = `${i + 1} / 2 / ${i + 2} / 3`; });
    return { cols: "3fr 1fr", rows: `repeat(${others.length}, 1fr)`, place };
  }
  const cols = layout === "row" ? n : fit ? bestCols(n, fit.W, fit.H, fit.aspect) : n <= 2 ? n : 2;
  const rows = Math.ceil(n / cols);
  act.forEach((s, i) => {
    const r = Math.floor(i / cols) + 1;
    const c = (i % cols) + 1;
    place[s] = `${r} / ${c} / ${r + 1} / ${c + 1}`;
  });
  return { cols: `repeat(${cols}, 1fr)`, rows: `repeat(${rows}, 1fr)`, place };
}
