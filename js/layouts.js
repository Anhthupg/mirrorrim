// Layout and resolution registries. A new layout = a new entry in LAYOUTS plus a branch in arrange();
// the stage places its views from arrange(), never by hand (and the menu's pictures are drawn from it too).
export const MAX_VIEWS = 4;

export const LAYOUTS = [
  { id: "grid", key: "layout_grid", hotkey: "g" },
  { id: "focus", key: "layout_focus", hotkey: "f" },
  { id: "single", key: "layout_single", hotkey: "s" },
  { id: "row", key: "layout_row", hotkey: "r" },
];

export const RESOLUTIONS = ["640x480", "1280x720", "1920x1080"];

// Is this source here now: a camera plugged in, or a phone / shared screen connected (store.js extras)?
export const present = (state, id) => !!id && (state.devices.some((d) => d.id === id) || !!state.extras?.[id]);

// Was this camera plugged in at some moment since the page opened (store.js seen)?
export const seenNow = (state, id) => !!id && state.seen?.[id] !== undefined;

// Slots (0..3) shown on the stage, in slot order: the chosen source is here now, OR it is a camera that was plugged in
// at some moment since the page opened. Unplugged DURING the session, a view keeps its place (black, with a message on
// it) and the other views do not move; plugged in again, its picture comes back. A camera only remembered from an
// earlier visit and not plugged in takes NO room (9/12/2026: «sao 1 camera mà vẫn 2 ô?» — a webcam remembered from
// last time left a black, unexplained second view); it stays chosen in its view's menu and appears when plugged in.
export function activeSlots(state) {
  return state.slots.map((id, i) => (present(state, id) || seenNow(state, id) ? i : -1)).filter((i) => i >= 0);
}

// The slot shown large: the chosen focus if it has a camera, else the first active slot.
export function effectiveFocus(state) {
  const act = activeSlots(state);
  return act.includes(state.focus) ? state.focus : (act[0] ?? 0);
}

export const GAP = 4; // CSS pixels between the views and around them
export const DEFAULT_ASPECT = 16 / 9; // a view whose picture has not arrived yet (its true shape replaces this at once)
const TIE = 0.01; // two ways within 1% of the same area count as equal (then: along the stage's long side)
const SMALL = 1 / 3; // "One view large": each small view is a third of the large one's height

// Where each view goes, in CSS pixels of a W × H stage: {rects: {slot: {x, y, w, h}}, area, how}.
// Every rectangle has EXACTLY its own picture's shape (aspects[slot] = width / height: a phone held upright is 9:16,
// a camera 16:9 or 4:3), so no view is letterboxed inside its frame and the free space is only around the views.
//   grid   all views the same height (one body at one scale); every way of cutting views 1→4 (in order) into rows is
//          tried, and the one whose pictures cover the MOST of the stage wins: one row on an ultrawide screen, two
//          rows on a laptop, a row of upright phones where four landscape cameras would go 2 × 2 (9/12/2026: «luôn
//          luôn diện tích coi là lớn nhất»). Equal within 1%: along the stage's long side.
//   row    one row, as large as it fits
//   single the chosen view alone, as large as it fits
//   focus  the chosen view large, the others a third of its height in a column beside it or a row under it,
//          whichever lets the large view be larger
// how = what was chosen, for tests and the menu's pictures: {rows: [2, 2]} or {focus: "side" | "under"}.
export function arrange(layout, act, focus, fit) {
  const { W = 0, H = 0, aspects = {} } = fit || {}; // no stage measured yet: nothing placed
  const ar = (s) => (aspects[s] > 0 ? aspects[s] : DEFAULT_ASPECT);
  if (!act.length || !(W > 2 * GAP) || !(H > 2 * GAP)) return { rects: {}, area: 0, how: null };
  if (layout === "single" || act.length === 1) return rowsFit([[act.includes(focus) ? focus : act[0]]], W, H, ar);
  if (layout === "row") return rowsFit([act], W, H, ar);
  if (layout === "focus") {
    const big = act.includes(focus) ? focus : act[0];
    const others = act.filter((s) => s !== big);
    return best([focusFit(big, others, W, H, ar, "side"), focusFit(big, others, W, H, ar, "under")], W >= H ? "side" : "under");
  }
  const ways = cuts(act).map((rows) => rowsFit(rows, W, H, ar)); // grid
  const top = Math.max(...ways.map((w) => w.area));
  const near = ways.filter((w) => w.area >= top * (1 - TIE));
  const along = (w) => (W >= H ? w.how.rows.length : -w.how.rows.length); // fewer rows on a wide stage, more on a tall one
  near.sort((a, b) => along(a) - along(b) || Math.max(...a.how.rows) - Math.max(...b.how.rows) || b.how.rows[0] - a.how.rows[0]);
  return near[0];
}

// Every way to cut the views, kept in order, into rows: [[0,1],[2,3]], [[0],[1,2,3]], … (2^(n-1) ways; n ≤ 4).
export function cuts(act) {
  const out = [];
  for (let mask = 0; mask < 1 << (act.length - 1); mask++) {
    const rows = [[act[0]]];
    for (let i = 1; i < act.length; i++) (mask & (1 << (i - 1)) ? rows.push([act[i]]) : rows[rows.length - 1].push(act[i]));
    out.push(rows);
  }
  return out;
}

// Rows of views, all the same height h, as large as the stage allows; rows centred, the block centred.
function rowsFit(rows, W, H, ar) {
  const sum = (r) => r.reduce((a, s) => a + ar(s), 0);
  let h = (H - 2 * GAP - (rows.length - 1) * GAP) / rows.length;
  for (const r of rows) h = Math.min(h, (W - 2 * GAP - (r.length - 1) * GAP) / sum(r));
  h = Math.max(h, 0);
  const rects = {};
  let y = (H - rows.length * h - (rows.length - 1) * GAP) / 2;
  for (const r of rows) {
    let x = (W - sum(r) * h - (r.length - 1) * GAP) / 2;
    for (const s of r) {
      rects[s] = { x, y, w: ar(s) * h, h };
      x += ar(s) * h + GAP;
    }
    y += h + GAP;
  }
  return { rects, area: rows.reduce((a, r) => a + sum(r) * h * h, 0), how: { rows: rows.map((r) => r.length) } };
}

// One view large (height hb), the others SMALL × hb high: in a column beside it ("side") or a row under it ("under").
function focusFit(big, others, W, H, ar, where) {
  const iw = W - 2 * GAP;
  const ih = H - 2 * GAP;
  const n = others.length;
  const ab = ar(big);
  const sa = others.map(ar);
  const hb = Math.max(0, where === "side"
    ? Math.min((iw - GAP) / (ab + SMALL * Math.max(...sa)), ih, (ih - (n - 1) * GAP) / (SMALL * n))
    : Math.min((ih - GAP) / (1 + SMALL), iw / ab, (iw - (n - 1) * GAP) / (SMALL * sa.reduce((a, b) => a + b, 0))));
  const hs = SMALL * hb;
  const rects = {};
  if (where === "side") {
    const bw = hb * ab + GAP + hs * Math.max(...sa);
    const x0 = (W - bw) / 2;
    rects[big] = { x: x0, y: (H - hb) / 2, w: hb * ab, h: hb };
    let y = (H - n * hs - (n - 1) * GAP) / 2;
    others.forEach((s, k) => { rects[s] = { x: x0 + hb * ab + GAP, y, w: hs * sa[k], h: hs }; y += hs + GAP; });
  } else {
    const y0 = (H - hb - GAP - hs) / 2;
    rects[big] = { x: (W - hb * ab) / 2, y: y0, w: hb * ab, h: hb };
    let x = (W - hs * sa.reduce((a, b) => a + b, 0) - (n - 1) * GAP) / 2;
    others.forEach((s, k) => { rects[s] = { x, y: y0 + hb + GAP, w: hs * sa[k], h: hs }; x += hs * sa[k] + GAP; });
  }
  return { rects, area: hb * hb * ab, how: { focus: where } }; // area = the large view's: what this layout is for
}

function best(ways, prefer) {
  const top = Math.max(...ways.map((w) => w.area));
  return ways.find((w) => w.area >= top * (1 - TIE) && w.how.focus === prefer) || ways.find((w) => w.area === top);
}
