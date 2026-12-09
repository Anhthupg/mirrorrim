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
// Measured on drawn test poses only (tools/gesture_check.mjs); how sure the models are about crossed forearms on real
// people is not measured yet.
import { SKELETONS } from "./skeletons.js";

export const REARM_MS = 1000; // the pose let go of this long (in every view) before it can fire again
export const GAP_MS = 500; // a view may miss the pose for this long (a frame the model was unsure of) without restarting

const HEAD = ["nose", "left_eye", "right_eye", "left_ear", "right_ear"];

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

// person = {fmt, kpts: [[x, y, conf]…]} in picture pixels (y down). → the point to draw the countdown at, or null.
function xOverHead(p, minConf) {
  const names = SKELETONS[p.fmt]?.names;
  if (!names) return null;
  const pt = (n) => { const k = p.kpts[names.indexOf(n)]; return k && k[2] >= minConf ? k : null; };
  const [le, lw, re, rw, ls, rs] = ["left_elbow", "left_wrist", "right_elbow", "right_wrist", "left_shoulder", "right_shoulder"].map(pt);
  const head = HEAD.map(pt).filter(Boolean);
  if (!le || !lw || !re || !rw || !ls || !rs || !head.length) return null;
  const X = crossing(le, lw, re, rw);
  if (!X) return null;
  // "Above the head" = above the TOP of the head, not the eyes (forearms crossed in front of the face cross near the
  // eyes; tools/gesture_check.mjs "x_at_face"). The top of the head is about 0.3 of the person's size above the highest
  // head point seen; size = the larger of shoulder width and head-to-shoulders height (a camera from the side sees
  // narrow shoulders, but the same height).
  const eyes = Math.min(...head.map((k) => k[1]));
  const size = Math.max(Math.hypot(ls[0] - rs[0], ls[1] - rs[1]), (ls[1] + rs[1]) / 2 - eyes);
  const top = eyes - 0.3 * size;
  return X[1] < top && lw[1] < top && rw[1] < top ? { x: X[0], y: X[1] } : null;
}

// A small drawing of the gesture for the menu (viewBox 0 0 40 56): points and lines, built into SVG by the panel.
export const GESTURES = [{
  id: "x_over_head",
  key: "g_x_over_head", // words in strings.js
  holdMs: 3000,
  test: xOverHead,
  figure: { // the forearms cross at (20, 6.7), well above the head (top at 15)
    head: [20, 19, 4],
    lines: [[[20, 23], [20, 40]], [[12, 27], [28, 27]], [[12, 27], [7, 17]], [[28, 27], [33, 17]], [[7, 17], [26, 2]],
      [[33, 17], [14, 2]], [[20, 40], [15, 54]], [[20, 40], [25, 54]]],
  },
}];

// Follows one gesture across the views. feed() for every detection result of a view; cue() for the drawing.
export function tracker(g) {
  const views = new Map(); // view → {start, last, at}
  let armed = true;
  let lastHeld = -Infinity; // the last time the pose was seen in any view
  return {
    // i = view, ms = when the frame was taken, people = the view's people. → {fire, start, at} when it fires.
    feed(i, ms, people, minConf) {
      const hit = people.map((p) => g.test(p, minConf)).find(Boolean) || null;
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
    reset() { views.clear(); armed = true; lastHeld = -Infinity; },
  };
}
