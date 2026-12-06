// Joint-angle registry: what "Joint angles" can show (the picker places each on its figures from the vertex point).
// A new angle = a new entry here (+ its words in strings.js); the picker, the drawing and tools/angles_csv.mjs all
// read this list. Points are named by the models' own point names (skeletons.js), so an angle works in every
// skeleton format that has those points.
//   kind "joint":    the angle at the middle point B, between B→A and B→C (180° = in a straight line)
//   kind "vertical": the angle between A→B and straight up in the picture (0° = upright)
// "mid:a,b" = the midpoint of a and b (or the one of them that is seen).
// 2D ONLY: the angle AS THIS CAMERA SEES IT (a projection). It is the true joint angle only when the joint moves in a
// plane facing the camera (an elbow seen from the side); seen at a slant, the number is off.
import { SKELETONS, HAND21_NAMES, sideKnown } from "./skeletons.js";

const side = (s) => (s === "L" ? "left" : "right");
const arm = (j, s, pts) => ({ id: `${j}_${s}`, joint: j, side: s, part: "body", kind: "joint", pts, fig: "body" });
const finger = (f, level, pts) => ({ id: `f_${f}_${level}`, joint: level, finger: f, part: "hand", kind: "joint", pts, fig: "hand" });

export const ANGLES = [
  ...["L", "R"].flatMap((s) => [
      arm("shoulder", s, [`${side(s)}_hip`, `${side(s)}_shoulder`, `${side(s)}_elbow`]),
      arm("elbow", s, [`${side(s)}_shoulder`, `${side(s)}_elbow`, `${side(s)}_wrist`]),
      // wrist: forearm (body elbow → hand wrist) against the hand (hand wrist → middle-finger knuckle); needs the body's
      // elbow AND the hand found at that wrist
      { id: `wrist_${s}`, joint: "wrist", side: s, part: "wrist", kind: "joint", pts: [`${side(s)}_elbow`, "wrist", "middle_finger_mcp"], fig: "body" },
      // legs: hip = trunk against thigh (about 90° sitting upright, 180° standing); knee; ankle needs a foot point,
      // which only MediaPipe Holistic has (YOLO's COCO points stop at the ankle)
      arm("hip", s, [`${side(s)}_shoulder`, `${side(s)}_hip`, `${side(s)}_knee`]),
      arm("knee", s, [`${side(s)}_hip`, `${side(s)}_knee`, `${side(s)}_ankle`]),
      arm("ankle", s, [`${side(s)}_knee`, `${side(s)}_ankle`, `${side(s)}_foot_index`]),
  ]),
  { id: "neck", joint: "neck", part: "body", kind: "vertical", pts: ["mid:left_shoulder,right_shoulder", "mid:left_ear,right_ear"], fig: "body" },
  { id: "trunk", joint: "trunk", part: "body", kind: "vertical", pts: ["mid:left_hip,right_hip", "mid:left_shoulder,right_shoulder"], fig: "body" },
  // fingers (every hand that is found), drawn on the picker's hand with the fingers up
  finger("thumb", "mcp", ["thumb_cmc", "thumb_mcp", "thumb_ip"]),
  finger("thumb", "ip", ["thumb_mcp", "thumb_ip", "thumb_tip"]),
  ...["index", "middle", "ring", "pinky"].flatMap((f) => {
    const n = f === "pinky" ? "pinky" : `${f}_finger`;
    return [
      finger(f, "mcp", ["wrist", `${n}_mcp`, `${n}_pip`]),
      finger(f, "pip", [`${n}_mcp`, `${n}_pip`, `${n}_dip`]),
      finger(f, "dip", [`${n}_pip`, `${n}_dip`, `${n}_tip`]),
    ];
  }),
];

// Which skeleton formats can measure each body angle (all its points exist there), derived from skeletons.js:
// the picker says when an angle needs MediaPipe Holistic.
for (const a of ANGLES) {
  if (a.part === "hand") continue;
  const names = a.part === "wrist" ? [a.pts[0]] : a.pts.flatMap((n) => (n.startsWith("mid:") ? n.slice(4).split(",") : [n]));
  a.formats = Object.keys(SKELETONS).filter((f) => names.every((n) => SKELETONS[f].names.includes(n)));
}

export const ANGLE_IDS = new Set(ANGLES.map((a) => a.id));

// Quick sets for the picker's buttons (computed from the list above).
export const ANGLE_PRESETS = [
  { key: "ang_pre_arms", ids: ANGLES.filter((a) => ["shoulder", "elbow", "wrist"].includes(a.joint)).map((a) => a.id) },
  { key: "ang_pre_legs", ids: ANGLES.filter((a) => ["hip", "knee", "ankle"].includes(a.joint)).map((a) => a.id) },
  { key: "ang_pre_fingers", ids: ANGLES.filter((a) => a.part === "hand").map((a) => a.id) },
  { key: "ang_pre_posture", ids: ANGLES.filter((a) => a.kind === "vertical").map((a) => a.id) },
  { key: "ang_pre_none", ids: [] },
];
export const DEFAULT_ANGLES = ["elbow_L", "elbow_R", "wrist_L", "wrist_R", "neck"];
export const needsHands = (ids) => ids.some((id) => { const a = ANGLES.find((x) => x.id === id); return a && a.part !== "body"; });

const HAND_IDX = Object.fromEntries(HAND21_NAMES.map((n, i) => [n, i]));
const BODY_IDX = Object.fromEntries(Object.entries(SKELETONS).map(([f, s]) => [f, Object.fromEntries(s.names.map((n, i) => [n, i]))]));

// A body point by name ("mid:a,b" allowed) if seen surely enough, else null.
function bodyPoint(p, name, minConf) {
  const idx = BODY_IDX[p.fmt];
  const get = (n) => { const k = p.kpts[idx[n]]; return idx[n] != null && k && k[2] >= minConf ? k : null; };
  if (!name.startsWith("mid:")) return get(name);
  const [a, b] = name.slice(4).split(",").map(get);
  return a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a || b;
}

function degrees(kind, A, B, C) {
  if (kind === "vertical") { // A → B against straight up (0, -1)
    const dx = B[0] - A[0];
    const dy = B[1] - A[1];
    const len = Math.hypot(dx, dy);
    return len ? (Math.acos(Math.max(-1, Math.min(1, -dy / len))) * 180) / Math.PI : null;
  }
  const ux = A[0] - B[0], uy = A[1] - B[1], vx = C[0] - B[0], vy = C[1] - B[1];
  const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
  return lu && lv ? (Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv)))) * 180) / Math.PI : null;
}

// The hand found AT this body wrist (by the wrist search, or Holistic's own hand) whose wrist is nearest it, within
// reach. A hand found elsewhere in the picture (no body wrist led to it) is never paired: with crossed arms that
// would join one arm to the other hand.
function handAt(hands, W, E) {
  hands = hands.filter((h) => h.sideFrom === "body" || h.sideFrom === "holistic");
  const reach = Math.max(40, E ? 0.6 * Math.hypot(W[0] - E[0], W[1] - E[1]) : 0);
  let best = null;
  let bestD = Infinity;
  for (const h of hands) {
    const d = Math.hypot(h.pts[0][0] - W[0], h.pts[0][1] - W[1]);
    if (d < bestD && d < reach) { best = h; bestD = d; }
  }
  return best;
}

// One angle of one person (or null if a point is not seen surely enough).
function bodyAngle(a, p, hands, minConf) {
  if (a.part === "wrist") {
    const E = bodyPoint(p, a.pts[0], minConf);
    const W = bodyPoint(p, `${side(a.side)}_wrist`, minConf);
    const h = W && E ? handAt(hands, W, E) : null;
    if (!h) return null;
    const P = [E, h.pts[HAND_IDX.wrist], h.pts[HAND_IDX.middle_finger_mcp]];
    const deg = degrees(a.kind, ...P);
    return deg == null ? null : { A: P[0], B: P[1], C: P[2], deg };
  }
  const P = a.pts.map((n) => bodyPoint(p, n, minConf));
  if (P.some((x) => !x)) return null;
  const deg = degrees(a.kind, ...P, P[1]);
  return deg == null ? null : { A: P[0], B: P[1], C: P[2] ?? null, deg };
}

// The chosen angles in one view: [{id, joint, kind, A, B, C, deg, side}] in pixels of the camera's own picture.
// side = "L" / "R" only when it is KNOWN (skeletons.js sideKnown: head and a shoulder seen; a hand found at such a
// body); otherwise null. When a person's side is not known, a chosen joint ("right wrist") is measured on whichever arm
// or leg is seen, as "side unknown", and the model's two guesses at the same spot give one number, not two.
// people / hands as the detectors give them; ids = chosen angle ids (all of them if omitted).
export function measure(people, hands, ids = null, minConf = 0.5) {
  const want = ids ? ANGLES.filter((a) => ids.includes(a.id)) : ANGLES;
  const out = [];
  for (const a of want) {
    if (a.part !== "hand") continue;
    for (const h of hands) {
      const [A, B, C] = a.pts.map((n) => h.pts[HAND_IDX[n]]);
      const deg = degrees(a.kind, A, B, C);
      if (deg != null) out.push({ id: a.id, joint: a.joint, kind: a.kind, A, B, C, deg, side: h.side ?? null });
    }
  }
  for (const p of people) {
    const known = sideKnown(p, minConf);
    const body = want.filter((a) => a.part !== "hand");
    // side unknown: a chosen joint on either side means that joint wherever it is seen
    const todo = known ? body : ANGLES.filter((a) => a.part !== "hand" && body.some((b) => b.joint === a.joint));
    const unknownHere = [];
    for (const a of todo) {
      const g = bodyAngle(a, p, hands, minConf);
      if (!g) continue;
      if (known || !a.side) { out.push({ id: a.id, joint: a.joint, kind: a.kind, ...g, side: a.side ?? null }); continue; }
      const reach = Math.max(12, 0.2 * Math.min(Math.hypot(g.A[0] - g.B[0], g.A[1] - g.B[1]), g.C ? Math.hypot(g.C[0] - g.B[0], g.C[1] - g.B[1]) : Infinity));
      if (unknownHere.some((u) => u.joint === a.joint && Math.hypot(u.B[0] - g.B[0], u.B[1] - g.B[1]) < reach)) continue; // same joint twice
      const m = { id: a.id, joint: a.joint, kind: a.kind, ...g, side: null };
      unknownHere.push(m);
      out.push(m);
    }
  }
  return out;
}
