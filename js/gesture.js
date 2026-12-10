// Gestures that tell the app to do something, seen by the skeleton detection (pose.js), with a countdown: the pose
// must be HELD for a few seconds, a ring on the view counts down, and letting go cancels it. After it fires, the pose
// must be let go of (for REARM_MS) before it can fire again. Registry: a new gesture = a new entry in GESTURES.
//
// "x_over_head" (9/12/2026, to save the last 90 seconds, memory.js): the two FOREARMS crossed in an X ABOVE THE HEAD.
// Why this one: arms raised and held above the head is common in dance (ballet's fifth position "en haut" is held for
// seconds), so "hands up" would save by mistake; a held X over the head is rare in dance and never happens while
// playing an instrument. Arms folded on the chest, or crossed in front of the face, cross too, but below the top of the
// head: not counted. It needs the elbows, wrists, both shoulders and a point of the head, surely seen (the confidence
// threshold of the menu).
// Measured on drawn test poses (tools/gesture_check.mjs), and on ONE real try (9/12/2026, a laptop camera, a frame of
// the person's own screenshot run through tools/pose_still.mjs): NEITHER model saw the X. YOLO11n-pose put both wrists
// on the SAME hand (the other forearm's wrist was not found) and its elbow on the face; MediaPipe Holistic found no
// person at that distance and garbage at a smaller scale. Brightness was 46%: not the light. Crossed, overlapping
// forearms are a weak spot of these keypoint models: a gesture whose limbs do not overlap is likely to be seen far
// better. Before choosing a new gesture, run tools/pose_still.mjs on a real photo of it.
// WHY it is not seen (9/12/2026, first real try: «dấu chữ x chắc đang tối quá không nhận?», the picture ended at the
// shoulders): explain() says how far a person got (STEPS) and what is missing, with the model's own confidences and
// the room left above the head, so the app SAYS why instead of anyone guessing (the menu's "Now" line;
// tools/gesture_why.mjs on a saved skeleton file).
import { SKELETONS } from "./skeletons.js";

export const REARM_MS = 1000; // the pose let go of this long (in every view) before it can fire again
export const GAP_MS = 500; // a view may miss the pose for this long (a frame the model was unsure of) without restarting

const HEAD = ["nose", "left_eye", "right_eye", "left_ear", "right_ear"];
const ARMS = ["left_elbow", "left_wrist", "right_elbow", "right_wrist"];
// How far a person got towards the X, in order (the best person of a view is the one that got furthest).
export const STEPS = ["no_person", "no_shoulders", "no_head", "no_arms", "not_crossed", "below_head", "ok"];
// Room above the top of the head, in person sizes, below which the raised wrists are likely outside the picture: the
// drawn X of tools/gesture_check.mjs has its wrists 0.4 of a size above the top of the head; 0.5 leaves a little margin.
// A rough guide for the "move back" hint, not a measurement on people.
export const ROOM_MIN = 0.5;

// Do segments AB and CD cross? → the crossing point, or null.
export function crossing(A, B, C, D) {
  const r = [B[0] - A[0], B[1] - A[1]];
  const s = [D[0] - C[0], D[1] - C[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null; // parallel
  const q = [C[0] - A[0], C[1] - A[1]];
  const t = (q[0] * s[1] - q[1] * s[0]) / den;
  const u = (q[0] * r[1] - q[1] * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [A[0] + t * r[0], A[1] + t * r[1]] : null;
}

// person = {fmt, kpts: [[x, y, conf]…]} in picture pixels (y down). → {why (one of STEPS), at: the point to draw the
// countdown at (why "ok" only), conf: the model's confidence for each elbow and wrist, missing: the arm points below
// the threshold, room: space above the top of the head in person sizes (null until the head and shoulders are seen)}.
export function explainX(p, minConf) {
  const names = SKELETONS[p.fmt]?.names;
  if (!names) return { why: "no_person" };
  const raw = (n) => p.kpts[names.indexOf(n)];
  const pt = (n) => { const k = raw(n); return k && k[2] >= minConf ? k : null; };
  const conf = Object.fromEntries(ARMS.map((n) => [n, raw(n) ? Math.round(raw(n)[2] * 100) / 100 : 0]));
  const ls = pt("left_shoulder");
  const rs = pt("right_shoulder");
  if (!ls || !rs) return { why: "no_shoulders", conf, room: null };
  const head = HEAD.map(pt).filter(Boolean);
  if (!head.length) return { why: "no_head", conf, room: null };
  // "Above the head" = above the TOP of the head, not the eyes (forearms crossed in front of the face cross near the
  // eyes; tools/gesture_check.mjs "x_at_face"). The top of the head is about 0.3 of the person's size above the highest
  // head point seen; size = the larger of shoulder width and head-to-shoulders height (a camera from the side sees
  // narrow shoulders, but the same height).
  const eyes = Math.min(...head.map((k) => k[1]));
  const size = Math.max(Math.hypot(ls[0] - rs[0], ls[1] - rs[1]), (ls[1] + rs[1]) / 2 - eyes);
  const top = eyes - 0.3 * size;
  const room = Math.round((top / size) * 100) / 100; // the picture's top edge is y = 0
  const missing = ARMS.filter((n) => !pt(n));
  if (missing.length) return { why: "no_arms", conf, missing, room };
  const [le, lw, re, rw] = ARMS.map(pt);
  const X = crossing(le, lw, re, rw);
  if (!X) return { why: "not_crossed", conf, room };
  if (!(X[1] < top && lw[1] < top && rw[1] < top)) return { why: "below_head", conf, room };
  return { why: "ok", at: { x: X[0], y: X[1] }, conf, room };
}

// A small drawing of the gesture for the menu (viewBox 0 0 40 56): points and lines, built into SVG by the panel.
export const GESTURES = [{
  id: "x_over_head",
  key: "g_x_over_head", // words in strings.js
  holdMs: 3000,
  explain: explainX,
  figure: { // the forearms cross at (20, 6.7), well above the head (top at 15)
    head: [20, 19, 4],
    lines: [[[20, 23], [20, 40]], [[12, 27], [28, 27]], [[12, 27], [7, 17]], [[28, 27], [33, 17]], [[7, 17], [26, 2]],
      [[33, 17], [14, 2]], [[20, 40], [15, 54]], [[20, 40], [25, 54]]],
  },
}];

// The furthest any of a view's people got (explain() of each), or "no_person".
export function best(g, people, minConf) {
  let b = { why: "no_person" };
  for (const p of people) {
    const e = g.explain(p, minConf);
    if (STEPS.indexOf(e.why) > STEPS.indexOf(b.why)) b = e;
  }
  return b;
}

// Follows one gesture across the views. feed() for every detection result of a view; cue() for the drawing; now() for
// the menu's "why not yet" line.
export function tracker(g) {
  const views = new Map(); // view → {start, last, at}
  const seen = new Map(); // view → the last explain() result, with its ms
  let armed = true;
  let lastHeld = -Infinity; // the last time the pose was seen in any view
  return {
    // i = view, ms = when the frame was taken, people = the view's people. → {fire, start, at} when it fires.
    feed(i, ms, people, minConf) {
      const b = best(g, people, minConf);
      seen.set(i, { ...b, ms });
      const hit = b.why === "ok" ? b.at : null;
      let v = views.get(i);
      if (hit) {
        if (!v || ms - v.last > GAP_MS) v = { start: ms };
        v.last = ms;
        v.at = hit;
        views.set(i, v);
        lastHeld = ms;
      } else if (v && ms - v.last > GAP_MS) {
        views.delete(i);
        v = null;
      }
      if (!armed && ms - lastHeld >= REARM_MS) armed = true;
      if (hit && armed && ms - v.start >= g.holdMs) {
        armed = false;
        return { fire: true, start: v.start, at: ms };
      }
      return { fire: false };
    },
    // What to draw on view i now: null, or {x, y, frac (0–1 of the hold), left (whole seconds left), done (fired, not
    // let go of yet)}.
    cue(i, now) {
      const v = views.get(i);
      if (!v || now - v.last > GAP_MS) return null;
      const held = Math.min(g.holdMs, Math.max(0, v.last - v.start));
      return { x: v.at.x, y: v.at.y, frac: armed ? held / g.holdMs : 1, left: Math.max(1, Math.ceil((g.holdMs - held) / 1000)), done: !armed };
    },
    // Each view's last result, if seen in the last 1.5 s: [{i, why, conf, missing, room, ms}].
    now(nowMs) {
      return [...seen.entries()].filter(([, e]) => nowMs - e.ms <= 1500).sort(([a], [b]) => a - b).map(([i, e]) => ({ i, ...e }));
    },
    reset() { views.clear(); seen.clear(); armed = true; lastHeld = -Infinity; },
  };
}
