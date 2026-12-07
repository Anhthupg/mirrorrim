// MediaPipe Hand Landmarker (21 points per hand), used with YOLO: searched in a square crop around each wrist
// (pointing along the forearm), so small hands in a wide shot are still found; when no wrist is seen (e.g. a camera
// looking down at the hands), searched in the whole frame.
import { vision, create, square } from "./mp.js";
import { SKELETONS, sideKnown } from "./skeletons.js";

const HAND_URL = new URL("../models/hand_landmarker.task", import.meta.url).href;
const HC = 256; // crop around a wrist
const HF = 512; // whole frame, letterboxed
let model = null;
let delegate = "";
let cropCtx = null;
let fullCtx = null;

export const ready = () => !!model;

export async function load() {
  if (model) return delegate;
  const { mod } = await vision();
  const r = await create(mod.HandLandmarker, {
    baseOptions: { modelAssetPath: HAND_URL },
    runningMode: "IMAGE",
    numHands: 2,
    minHandDetectionConfidence: 0.3,
    minHandPresenceConfidence: 0.3,
  });
  model = r.task;
  delegate = r.delegate;
  cropCtx = new OffscreenCanvas(HC, HC).getContext("2d", { willReadFrequently: true });
  fullCtx = new OffscreenCanvas(HF, HF).getContext("2d", { willReadFrequently: true });
  return delegate;
}

// Square crop around each wrist: centred a little past the wrist along the forearm, about two forearms wide.
function crops(p, minConf) {
  const out = [];
  const ys = p.kpts.map((k) => k[1]);
  const bh = Math.max(...ys) - Math.min(...ys);
  for (const [w, e, side] of SKELETONS[p.fmt].arms) {
    const W = p.kpts[w];
    if (W[2] < minConf) continue;
    const E = p.kpts[e];
    let [cx, cy] = W;
    let size = 0.3 * bh;
    if (E[2] >= minConf) {
      const dx = W[0] - E[0];
      const dy = W[1] - E[1];
      cx += 0.45 * dx;
      cy += 0.45 * dy;
      size = Math.max(1.8 * Math.hypot(dx, dy), 0.15 * bh);
    }
    size = Math.max(size, 64);
    out.push({ side, wrist: W, x0: cx - size / 2, y0: cy - size / 2, size });
  }
  return out;
}

export function aroundWrists(video, p, minConf) {
  const found = [];
  const known = sideKnown(p, minConf); // without the head and a shoulder, the body's own left / right is a guess
  for (const c of crops(p, minConf)) {
    cropCtx.fillStyle = "#000";
    cropCtx.fillRect(0, 0, HC, HC);
    cropCtx.drawImage(video, c.x0, c.y0, c.size, c.size, 0, 0, HC, HC);
    let best = null;
    let bestD = Infinity;
    const r = model.detect(cropCtx.canvas);
    (r.landmarks || []).forEach((lm, k) => { // the hand whose wrist is nearest the body's wrist
      const pts = lm.map((q) => [c.x0 + q.x * c.size, c.y0 + q.y * c.size]);
      const d = Math.hypot(pts[0][0] - c.wrist[0], pts[0][1] - c.wrist[1]);
      if (d < bestD) { bestD = d; best = { pts, label: r.handedness?.[k]?.[0]?.categoryName ?? null, score: r.handedness?.[k]?.[0]?.score ?? null }; }
    });
    // side = the body's wrist it was found at, ONLY if the body's left / right is known, else null (unknown);
    // label / score = MediaPipe's own left/right guess from the hand's look and its probability (0.5–1), kept to check
    // it against the body (tools/handedness_check.mjs), never used as the side; near = how close its wrist is to the body's
    if (best && bestD < 0.5 * c.size) {
      found.push({ side: known ? c.side : null, sideFrom: "body", label: best.label, score: best.score, pts: best.pts, near: bestD / c.size });
    }
  }
  return found;
}

// ---- one hand, once (pure function; checked by tools/hands_check.mjs) ----
// Hand size: wrist to middle-finger knuckle (points 0 and 9).
const size = (h) => Math.hypot(h.pts[9][0] - h.pts[0][0], h.pts[9][1] - h.pts[0][1]) || 1;
const meanDist = (a, b) => a.pts.reduce((s, p, k) => s + Math.hypot(p[0] - b.pts[k][0], p[1] - b.pts[k][1]), 0) / a.pts.length;
const wristDist = (a, b) => Math.hypot(a.pts[0][0] - b.pts[0][0], a.pts[0][1] - b.pts[0][1]);

// The same physical hand found twice is kept once: two hands cannot have their wrists within a third of a hand of each
// other, or lie on top of each other. It happens when the model puts both body wrists on one spot (a lone forearm),
// so both wrists' crops catch the one hand, and when MediaPipe's two-hand search returns one hand twice.
// Kept: the one nearest its body wrist, else the one whose left/right label MediaPipe is surer of (the only per-hand
// certainty it gives; it is not a hand-detection confidence). Nothing else is changed: no side is invented or
// carried over from earlier frames.
export function dedupe(hands) {
  const order = [...hands].sort((a, b) => (a.near != null && b.near != null ? a.near - b.near : (b.score ?? 0) - (a.score ?? 0)));
  const out = [];
  const same = (o, h) => { const s = Math.max(size(o), size(h)); return wristDist(o, h) < 0.33 * s || meanDist(o, h) < 0.35 * s; };
  for (const h of order) if (!out.some((o) => same(o, h))) out.push(h);
  return out;
}

export function wholeFrame(video) {
  const back = square(fullCtx, video);
  const r = model.detect(fullCtx.canvas);
  // No body to say which hand it is: the side is UNKNOWN (null). MediaPipe's own handedness guess is kept in `label`
  // (score = its probability, 0.5–1) for the data, never used as a side: it flipped between frames in tests, and its
  // documentation disagrees on un-mirrored pictures (old Hands: "assumes a mirrored picture, swap otherwise"; Hand
  // Landmarker: "a mirrored picture inverts it"). Which is right on this app's raw picture is MEASURED, not assumed:
  // tools/handedness_check.mjs compares it with the body's known side.
  return (r.landmarks || []).map((lm, k) => ({
    side: null,
    sideFrom: "mediapipe",
    label: r.handedness?.[k]?.[0]?.categoryName ?? null,
    score: r.handedness?.[k]?.[0]?.score ?? null,
    pts: lm.map(back),
  }));
}
