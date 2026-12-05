// Detector registry: what the "Model" buttons offer. Each module exports load() → label and
// detect(video, view, opts) → {people: [{fmt, kpts: [[x, y, conf]…]}], hands: [{side, pts}]} in video pixels.
// A new model = a new det-*.js file + a line here (+ its name in strings.js).
export const DETECTORS = [
  // YOLO11-pose 17 points (Ultralytics, AGPL-3.0) via onnxruntime-web, + MediaPipe hands searched at the wrists
  { id: "yolo", key: "det_yolo", load: () => import("./det-yolo.js") },
  // MediaPipe Holistic (Google, Apache-2.0): body 33 points incl. thumb/index/little finger, both hands 21, face
  { id: "holistic", key: "det_holistic", load: () => import("./det-holistic.js") },
];
