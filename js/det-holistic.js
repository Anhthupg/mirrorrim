// Detector "holistic": MediaPipe Holistic Landmarker (Google, Apache-2.0, vendored), one person: body 33 points
// (with thumb, index and little-finger points and feet), both hands 21 points each, and face (not drawn).
import { vision, create, square } from "./mp.js";
import { sideKnown } from "./skeletons.js";

const MODEL_URL = new URL("../models/holistic_landmarker.task", import.meta.url).href;
const N = 512; // frame letterboxed to a square
let model = null;
let ctx = null;

export async function load() {
  const { mod } = await vision();
  const r = await create(mod.HolisticLandmarker, {
    baseOptions: { modelAssetPath: MODEL_URL },
    runningMode: "IMAGE",
    minPoseDetectionConfidence: 0.4,
    minPosePresenceConfidence: 0.4,
    minHandLandmarksConfidence: 0.3,
    outputFaceBlendshapes: false,
    outputPoseSegmentationMasks: false,
  });
  model = r.task;
  ctx = new OffscreenCanvas(N, N).getContext("2d", { willReadFrequently: true });
  return `MediaPipe Holistic · ${r.delegate}`;
}

export async function detect(video, view, opts) {
  const back = square(ctx, video);
  const r = model.detect(ctx.canvas);
  const people = (r.poseLandmarks || []).slice(0, 1)
    .map((lm) => ({ fmt: "mp33", kpts: lm.map((q) => [...back(q), q.visibility ?? 1]) }));
  // Holistic names its hands left / right from its own body model: as with the body, that is known only when the head
  // and a shoulder are seen (skeletons.js sideKnown); else the hand is drawn and saved as side unknown (null).
  const known = people.length > 0 && sideKnown(people[0], opts?.minConf ?? 0.5);
  const hands = [];
  for (const [list, side] of [[r.leftHandLandmarks, "L"], [r.rightHandLandmarks, "R"]]) {
    if (list?.[0]?.length) hands.push({ side: known ? side : null, sideFrom: "holistic", score: null, pts: list[0].map(back) });
  }
  return { people, hands, handsFresh: true }; // Holistic finds the hands on every frame
}
