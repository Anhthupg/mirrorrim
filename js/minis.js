// Small pictures drawn from data, so the menu SHOWS instead of telling (no image files; the app's own functions):
//   layoutMini: where the views go in a layout, from layouts.js arrange(), the very function the stage uses, so the
//     picture cannot disagree with the screen
//   eachMini: one small frame per view, apart from each other: what "each view" saves (separate clean files)
//   screenMini: the screen as arranged now, in one frame, with a stick figure per view when detection is on: what
//     "whole screen" saves (one file, as seen, skeleton included)
import { svg } from "./dom.js";
import { arrange } from "./layouts.js";

const VH = 40; // every mini is 40 units high; its width follows the stage's shape

// "repeat(3, 1fr)" or "3fr 1fr" → track boundaries from 0 to 1
function bounds(tpl) {
  const m = tpl.match(/^repeat\((\d+), 1fr\)$/);
  const fr = m ? Array(Number(m[1])).fill(1) : tpl.split(/\s+/).map(parseFloat);
  const sum = fr.reduce((a, b) => a + b, 0);
  let acc = 0;
  return [0, ...fr.map((f) => (acc += f) / sum)];
}

// The views' rectangles (0–1 of the stage) in a layout: [{slot, x, y, w, h}].
export function layoutRects(layout, act, focus, aspect) {
  const a = arrange(layout, act, focus, { W: aspect * 1000, H: 1000, aspect: 16 / 9 });
  const cx = bounds(a.cols);
  const ry = bounds(a.rows);
  return Object.entries(a.place).map(([slot, area]) => {
    const [r1, c1, r2, c2] = area.split("/").map((x) => Number(x.trim()));
    return { slot: Number(slot), x: cx[c1 - 1], y: ry[r1 - 1], w: cx[c2 - 1] - cx[c1 - 1], h: ry[r2 - 1] - ry[r1 - 1] };
  });
}

function canvas(width, cls) {
  return svg("svg", { class: `mini ${cls}`, viewBox: `0 0 ${width} ${VH}`, "aria-hidden": "true" });
}

// One view's frame with its number (and a stick figure in the skeleton colours, if asked).
function tile(x, y, w, h, n, { fig = null, off = false } = {}) {
  const g = svg("g", { class: `t${off ? " off" : ""}` }, svg("rect", { x, y, width: w, height: h, rx: 1.5 }));
  if (fig) g.append(...figure(x, y, w, h, fig));
  g.append(svg("text", { x: x + 2.2, y: y + 6.2, class: "n" }, String(n)));
  return g;
}

// A stick figure fitted in a frame: head, trunk (middle colour), the player's left arm and leg in the left colour,
// the right ones in the right colour, left on the left as in a mirror.
function figure(x, y, w, h, pal) {
  const s = Math.min(w * 0.9, h);
  const cx = x + w / 2;
  const top = y + (h - s) / 2 + s * 0.12;
  const neck = top + s * 0.17;
  const hip = neck + s * 0.32;
  const foot = hip + s * 0.3;
  const L = { stroke: pal.left }, R = { stroke: pal.right }, M = { stroke: pal.mid };
  const line = (x1, y1, x2, y2, c) => svg("line", { x1, y1, x2, y2, class: "bone", style: `stroke:${c.stroke}` });
  return [
    svg("circle", { cx, cy: top + s * 0.08, r: s * 0.08, class: "head", style: `stroke:${M.stroke}` }),
    line(cx, neck, cx, hip, M),
    line(cx, neck, cx - s * 0.2, neck + s * 0.2, L), line(cx, neck, cx + s * 0.2, neck + s * 0.2, R),
    line(cx, hip, cx - s * 0.13, foot, L), line(cx, hip, cx + s * 0.13, foot, R),
  ];
}

// A layout's picture with the given views (numbers = view numbers).
export function layoutMini(layout, act, focus, aspect) {
  const W = Math.round(VH * aspect);
  const el = canvas(W, "lay");
  for (const r of layoutRects(layout, act, focus, aspect)) {
    el.append(tile(r.x * W + 1, r.y * VH + 1, r.w * W - 2, r.h * VH - 2, r.slot + 1));
  }
  return el;
}

// The whole screen as arranged now: one frame, the views in it, a stick figure in each if detection is on.
export function screenMini(layout, act, focus, aspect, { pose = false, pal = null } = {}) {
  const W = Math.round(VH * aspect);
  const el = canvas(W, "scr");
  el.append(svg("rect", { class: "frame", x: 0.5, y: 0.5, width: W - 1, height: VH - 1, rx: 2.5 }));
  for (const r of layoutRects(layout, act, focus, aspect)) {
    el.append(tile(r.x * W + 2, r.y * VH + 2, r.w * W - 4, r.h * VH - 4, r.slot + 1, { fig: pose ? pal : null }));
  }
  return el;
}

// Each view on its own: small separate frames in a row (on[i] false = that view is not chosen: drawn faded).
export function eachMini(act, on = null) {
  const n = Math.max(act.length, 1);
  const fw = 22;
  const fh = 14;
  const gap = 4;
  const W = n * fw + (n - 1) * gap + 2;
  const el = canvas(W, "each");
  el.setAttribute("viewBox", `0 0 ${W} ${VH}`);
  act.forEach((slot, k) => el.append(tile(1 + k * (fw + gap), (VH - fh) / 2, fw, fh, slot + 1, { off: on ? !on[slot] : false })));
  if (!act.length) el.append(svg("rect", { class: "none", x: 1, y: (VH - fh) / 2, width: fw, height: fh, rx: 1.5 }));
  return el;
}
