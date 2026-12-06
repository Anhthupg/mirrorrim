// MediaPipe Hand Landmarker (21 points per hand), used with YOLO: searched in a square crop around each wrist
// (pointing along the forearm), so small hands in a wide shot are still found; when no wrist is seen (e.g. a camera
// looking down at the hands), searched in the whole frame.
import { vision, create, square } from "./mp.js";
import { SKELETONS } from "./skeletons.js";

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
      if (d < bestD) { bestD = d; best = { pts, score: r.handedness?.[k]?.[0]?.score ?? null }; }
    });
    // side = the body's wrist it was found at (sure); score = MediaPipe's confidence that this is a hand
    if (best && bestD < 0.5 * c.size) found.push({ side: c.side, sideFrom: "body", score: best.score, pts: best.pts });
  }
  return found;
}

export function wholeFrame(video) {
  const back = square(fullCtx, video);
  const r = model.detect(fullCtx.canvas);
  // No body to say which hand it is: side is MediaPipe's own handedness label, kept as reported (colour only; its
  // documentation is not consistent about un-mirrored pictures, so the skeleton file marks it as MediaPipe's).
  return (r.landmarks || []).map((lm, k) => ({
    side: r.handedness?.[k]?.[0]?.categoryName === "Left" ? "L" : "R",
    sideFrom: "mediapipe",
    label: r.handedness?.[k]?.[0]?.categoryName ?? null,
    score: r.handedness?.[k]?.[0]?.score ?? null,
    pts: lm.map(back),
  }));
}
