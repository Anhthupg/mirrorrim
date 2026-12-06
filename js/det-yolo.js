// Detector "yolo": YOLO11n-pose (Ultralytics, AGPL-3.0) through onnxruntime-web (vendored; WebGPU, WASM fallback),
// 17 COCO points, only the LARGEST person in the view; hands (21 points) from hands.js on every 2nd frame of a view.
import * as hands from "./hands.js";

const MODEL_URL = new URL("../models/yolo11n-pose.onnx", import.meta.url).href;
const ORT_DIR = new URL("../vendor/onnxruntime-web/", import.meta.url).href;
const S = 640; // model input size
const A = 8400; // candidate boxes in the output (1 × 56 × 8400)
let ort = null;
let session = null;
let ctx = null;
const input = new Float32Array(3 * S * S);
const handCache = new Map(); // view → {frame, hands}

export async function load() {
  ort = await import(ORT_DIR + "ort.webgpu.bundle.min.mjs");
  ort.env.wasm.wasmPaths = ORT_DIR;
  ort.env.wasm.numThreads = 1; // a plain local server is not cross-origin isolated
  ctx = new OffscreenCanvas(S, S).getContext("2d", { willReadFrequently: true });
  let last = null;
  for (const ep of navigator.gpu ? ["webgpu", "wasm"] : ["wasm"]) {
    try {
      session = await ort.InferenceSession.create(MODEL_URL, { executionProviders: [ep] });
      return `YOLO11 · ${ep.toUpperCase()}`;
    } catch (err) {
      last = err;
    }
  }
  throw last || new Error("model");
}

function letterbox(video) {
  const W = video.videoWidth;
  const H = video.videoHeight;
  const s = Math.min(S / W, S / H);
  const w = Math.round(W * s);
  const h = Math.round(H * s);
  const dx = Math.floor((S - w) / 2);
  const dy = Math.floor((S - h) / 2);
  ctx.fillStyle = "rgb(114,114,114)";
  ctx.fillRect(0, 0, S, S);
  ctx.drawImage(video, dx, dy, w, h);
  const px = ctx.getImageData(0, 0, S, S).data;
  const N = S * S;
  for (let p = 0, q = 0; p < N; p++, q += 4) {
    input[p] = px[q] / 255;
    input[p + N] = px[q + 1] / 255;
    input[p + 2 * N] = px[q + 2] / 255;
  }
  return { s, dx, dy };
}

function iou(a, b) {
  const x1 = Math.max(a.x1, b.x1), y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2), y2 = Math.min(a.y2, b.y2);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return inter / ((a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - inter + 1e-6);
}

// Output rows: 0–3 box (cx, cy, w, h), 4 person score, then 17 × (x, y, visibility). Back to video pixels.
// Only the LARGEST person: a face on a poster or on the feedback screen behind is a "person" too.
function decode(d, { s, dx, dy }, minScore = 0.4, maxIou = 0.5) {
  const cand = [];
  for (let j = 0; j < A; j++) {
    const c = d[4 * A + j];
    if (c < minScore) continue;
    const cx = d[j], cy = d[A + j], w = d[2 * A + j], h = d[3 * A + j];
    cand.push({ c, j, x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2 });
  }
  cand.sort((a, b) => b.c - a.c);
  const keep = [];
  for (const b of cand) if (keep.length < 6 && keep.every((k) => iou(k, b) < maxIou)) keep.push(b);
  keep.sort((a, b) => (b.x2 - b.x1) * (b.y2 - b.y1) - (a.x2 - a.x1) * (a.y2 - a.y1));
  return keep.slice(0, 1).map((b) => ({
    fmt: "coco17",
    kpts: Array.from({ length: 17 }, (_, k) => [
      (d[(5 + 3 * k) * A + b.j] - dx) / s,
      (d[(6 + 3 * k) * A + b.j] - dy) / s,
      d[(7 + 3 * k) * A + b.j],
    ]),
  }));
}

export async function detect(video, view, opts) {
  const lb = letterbox(video);
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, S, S]) });
  const people = decode(out[session.outputNames[0]].data, lb);
  if (!opts.hands || !hands.ready()) return { people, hands: [], handsFresh: false };
  const c = handCache.get(view) || { frame: 0, hands: [] };
  const handsFresh = c.frame % 2 === 0; // hands are searched on every 2nd frame of a view; between, the last ones are drawn
  if (handsFresh) { // one hand found twice is kept once; without a body, a hand keeps the side it had a moment ago
    const before = c.hands;
    c.hands = hands.dedupe(people.flatMap((p) => hands.aroundWrists(video, p, opts.minConf)));
    if (!c.hands.length) c.hands = hands.keepSides(hands.dedupe(hands.wholeFrame(video)), before);
  }
  c.frame += 1;
  handCache.set(view, c);
  return { people, hands: c.hands, handsFresh };
}
