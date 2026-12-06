// Draws skeletons (any format in skeletons.js) and hands (21 points) on a view's canvas, matched to how the video
// is shown (object-fit: contain). Mirroring comes from the canvas's CSS class, same as the video.
// Colours come from the palette registry (palettes.js): player's left one colour, right another.
// Visibility: every line and dot gets an outline first (two passes), and thickness grows with the size of the
// view, so the drawing stays visible on light skin, wood and big screens.
import { SKELETONS, HAND21 } from "./skeletons.js";

const TIPS = new Set([4, 8, 12, 16, 20]); // fingertips: drawn larger

export function clear(canvas) {
  canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
}

export function draw(canvas, box, { people, hands = [], vw, vh, minConf, pal }) {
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
    for (const [a, b] of lines) {
      if (p.kpts[a][2] < minConf || p.kpts[b][2] < minConf) continue;
      const la = left.has(a);
      const lb = left.has(b);
      segs.push([p.kpts[a], p.kpts[b], la && lb ? COLOR.left : !la && !lb && a && b ? COLOR.right : COLOR.mid, 1.5 * u]);
    }
    p.kpts.forEach((P, k) => {
      if (P[2] >= minConf) dots.push([P, k === 0 ? COLOR.mid : left.has(k) ? COLOR.left : COLOR.right, 1.6 * u]);
    });
  }
  for (const h of hands) {
    const col = h.side === "L" ? COLOR.left : COLOR.right;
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
}
