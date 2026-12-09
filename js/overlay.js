// Draws skeletons (any format in skeletons.js) and hands (21 points) on a view's canvas, matched to how the video
// is shown (object-fit: contain). Mirroring comes from the canvas's CSS class, same as the video.
// Colours come from the palette registry (palettes.js): player's left one colour, right another, and the neutral
// "mid" colour for the middle of the body AND for anything whose side is not known (skeletons.js sideKnown(): no head
// and shoulder in the picture; a hand found with no such body). Never a side the picture cannot show.
// Joint angles (angles.js measure()) are drawn on top: an arc at the joint and the number of degrees in a small label.
// The canvas is mirrored with the video by CSS, so labels are flipped back on mirrored views to stay readable.
// A held gesture's countdown ring (gesture.js) is drawn last, on top of everything.
// Visibility: every line and dot gets an outline first (two passes), and thickness grows with the size of the
// view, so the drawing stays visible on light skin, wood and big screens.
import { SKELETONS, HAND21, sideKnown } from "./skeletons.js";

const TIPS = new Set([4, 8, 12, 16, 20]); // fingertips: drawn larger

export function clear(canvas) {
  canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
}

export function draw(canvas, box, { people, hands = [], vw, vh, minConf, pal, angles = [], mirror = false, cue = null }) {
  const COLOR = pal;
  const dpr = window.devicePixelRatio || 1;
  const W = Math.round(box.width * dpr);
  const H = Math.round(box.height * dpr);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const sc = Math.min(box.width / vw, box.height / vh);
  ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (box.width - vw * sc) / 2, dpr * (box.height - vh * sc) / 2);
  const u = Math.max(2, Math.min(vw * sc, vh * sc) / 220) / sc; // one "unit" of thickness, in video pixels

  // collect, then draw outlines under colours so joints stay clean
  const segs = []; // [A, B, colour, width]
  const dots = []; // [P, colour, radius]
  for (const p of people) {
    // a "person" with only a few sure points (e.g. just a forearm seen from above) is not drawn: stray dots confuse
    if (p.kpts.filter((k) => k[2] >= minConf).length < 4) continue;
    const { lines, left } = SKELETONS[p.fmt];
    const known = sideKnown(p, minConf); // a lone forearm: the model's "left" / "right" is a guess → neutral colour
    for (const [a, b] of lines) {
      if (p.kpts[a][2] < minConf || p.kpts[b][2] < minConf) continue;
      const la = left.has(a);
      const lb = left.has(b);
      segs.push([p.kpts[a], p.kpts[b], !known ? COLOR.mid : la && lb ? COLOR.left : !la && !lb && a && b ? COLOR.right : COLOR.mid, 1.5 * u]);
    }
    p.kpts.forEach((P, k) => {
      if (P[2] >= minConf) dots.push([P, !known || k === 0 ? COLOR.mid : left.has(k) ? COLOR.left : COLOR.right, 1.6 * u]);
    });
  }
  for (const h of hands) {
    const col = h.side === "L" ? COLOR.left : h.side === "R" ? COLOR.right : COLOR.mid; // null = side not known
    for (const [a, b] of HAND21) segs.push([h.pts[a], h.pts[b], col, 1.1 * u]);
    h.pts.forEach((q, k) => dots.push([q, col, (TIPS.has(k) ? 1.6 : 1.1) * u]));
  }

  ctx.lineCap = "round";
  for (const pass of [0, 1]) { // 0 = outline, 1 = colour
    for (const [A, B, col, w] of segs) {
      ctx.strokeStyle = pass ? col : pal.outline;
      ctx.lineWidth = pass ? w : w + pal.halo * u;
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.stroke();
    }
    for (const [P, col, r] of dots) {
      ctx.fillStyle = pass ? col : pal.outline;
      ctx.beginPath();
      ctx.arc(P[0], P[1], pass ? r : r + (pal.halo / 2) * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawAngles(ctx, angles, u, pal, mirror);
  drawCue(ctx, cue, u, mirror);
}

// The countdown of a held gesture (gesture.js): a large ring where the forearms cross, filling as the pose is held,
// the seconds left in the middle; a check mark once it has fired (until the pose is let go of). Big enough to read
// from across a room.
const CUE_FILL = "#ffffff";
const CUE_DONE = "#4ade80";
function drawCue(ctx, cue, u, mirror) {
  if (!cue) return;
  const R = 16 * u;
  ctx.save();
  ctx.translate(cue.x, cue.y);
  if (mirror) ctx.scale(-1, 1); // the canvas is flipped by CSS: flip the number back
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.beginPath();
  ctx.arc(0, 0, R + 3 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3 * u;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = cue.done ? CUE_DONE : CUE_FILL;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, cue.frac));
  ctx.stroke();
  ctx.fillStyle = cue.done ? CUE_DONE : CUE_FILL;
  ctx.font = `800 ${1.15 * R}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cue.done ? "✓" : String(cue.left), 0, 0.06 * R);
  ctx.restore();
}

const dir = (P, Q) => Math.atan2(Q[1] - P[1], Q[0] - P[0]);

// One arc per angle at its joint (kind "joint": between the two bones; kind "vertical": from straight up to the
// segment, with a dashed upright line), then every number on top so no arc covers a label.
function drawAngles(ctx, angles, u, pal, mirror) {
  if (!angles.length) return;
  const labels = [];
  ctx.lineCap = "round";
  for (const g of angles) {
    const col = g.side === "L" ? pal.left : g.side === "R" ? pal.right : pal.mid;
    let O;
    let a0;
    let d;
    let r;
    if (g.kind === "vertical") {
      O = g.A;
      const len = Math.hypot(g.B[0] - g.A[0], g.B[1] - g.A[1]);
      r = Math.max(5 * u, 0.45 * len);
      a0 = -Math.PI / 2;
      d = dir(g.A, g.B) - a0;
      ctx.setLineDash([2 * u, 2 * u]);
      for (const pass of [0, 1]) {
        ctx.strokeStyle = pass ? col : pal.outline;
        ctx.lineWidth = pass ? 0.8 * u : 0.8 * u + pal.halo * u;
        ctx.beginPath();
        ctx.moveTo(O[0], O[1]);
        ctx.lineTo(O[0], O[1] - 1.15 * r);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else {
      O = g.B;
      r = Math.max(4 * u, 0.3 * Math.min(Math.hypot(g.A[0] - O[0], g.A[1] - O[1]), Math.hypot(g.C[0] - O[0], g.C[1] - O[1])));
      a0 = dir(O, g.A);
      d = dir(O, g.C) - a0;
    }
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d <= -Math.PI) d += 2 * Math.PI;
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? col : pal.outline;
      ctx.lineWidth = pass ? 1.2 * u : 1.2 * u + pal.halo * u;
      ctx.beginPath();
      ctx.arc(O[0], O[1], r, a0, a0 + d, d < 0);
      ctx.stroke();
    }
    labels.push({ O, mid: a0 + d / 2, r, text: `${Math.round(g.deg)}°`, col }); // the number goes on the bisector
  }
  const fs = 6.5 * u;
  ctx.font = `700 ${fs}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const placed = []; // label boxes already drawn: a new label moves further out along its bisector until it is clear
  const hits = (b) => placed.some((q) => Math.abs(q.x - b.x) < (q.w + b.w) / 2 && Math.abs(q.y - b.y) < (q.h + b.h) / 2);
  for (const { O, mid, r, text, col } of labels) {
    const w = ctx.measureText(text).width + 2.4 * u;
    const h = fs + 1.6 * u;
    let box = null;
    for (let k = 0; k < 8 && (!box || hits(box)); k++) {
      const dist = r + 6 * u + k * 0.9 * h;
      box = { x: O[0] + Math.cos(mid) * dist, y: O[1] + Math.sin(mid) * dist, w, h };
    }
    placed.push(box);
    const { x, y } = box;
    ctx.save();
    ctx.translate(x, y);
    if (mirror) ctx.scale(-1, 1); // the canvas is flipped by CSS: flip the label back
    ctx.fillStyle = pal.outline;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.fillText(text, 0, 0.06 * fs);
    ctx.restore();
  }
}
