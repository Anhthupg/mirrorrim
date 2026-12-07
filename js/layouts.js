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
// Used for three and four views (two views follow the stage's long side instead: see arrange()).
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
  if (layout === "focus") { // one view large ("pinned"), the others small beside it: a column on a wide stage, a row under it on a tall one
    const others = act.filter((s) => s !== focus);
    if (fit && fit.H > fit.W) {
      place[focus] = `1 / 1 / 2 / ${others.length + 1}`;
      others.forEach((s, i) => { place[s] = `2 / ${i + 1} / 3 / ${i + 2}`; });
      return { cols: `repeat(${others.length}, 1fr)`, rows: "3fr 1fr", place };
    }
    place[focus] = `1 / 1 / ${others.length + 1} / 2`;
    others.forEach((s, i) => { place[s] = `${i + 1} / 2 / ${i + 2} / 3`; });
    return { cols: "3fr 1fr", rows: `repeat(${others.length}, 1fr)`, place };
  }
  // Two views lie along the stage's LONG side, as in Final Cut Pro's angle viewer: side by side on a wide stage, one
  // above the other on a tall one (an iPad upright). The user's choice (6/12/2026), even where stacking would make
  // each picture a little larger (laptop with the menu open): two angles are compared left and right.
  const cols = layout === "row" ? n : n === 2 ? (fit && fit.H > fit.W ? 1 : 2) : fit ? bestCols(n, fit.W, fit.H, fit.aspect) : 2;
  const rows = Math.ceil(n / cols);
  act.forEach((s, i) => {
    const r = Math.floor(i / cols) + 1;
    const c = (i % cols) + 1;
    place[s] = `${r} / ${c} / ${r + 1} / ${c + 1}`;
  });
  return { cols: `repeat(${cols}, 1fr)`, rows: `repeat(${rows}, 1fr)`, place };
}
