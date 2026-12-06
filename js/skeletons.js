// Skeleton formats (registry). A detector tags each person with a format; the overlay draws from here, the hand
// search finds wrists and elbows from here, and the skeleton file's header lists the point names from here.
// Point names are the models' own (COCO / MediaPipe); "left" = the PLAYER's left. The left-side set and the arms
// are derived from the names, never typed twice. A new detector with new points = a new entry here.
const fmt = (names, lines) => ({
  names,
  lines,
  left: new Set(names.flatMap((n, i) => (/(^|_)left(_|$)/.test(n) ? [i] : []))),
  arms: [["left", "L"], ["right", "R"]].map(([s, side]) => [names.indexOf(`${s}_wrist`), names.indexOf(`${s}_elbow`), side]), // [wrist, elbow, side]
});

export const SKELETONS = {
  // YOLO11-pose (COCO keypoints)
  coco17: fmt(
    ["nose", "left_eye", "right_eye", "left_ear", "right_ear", "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
      "left_wrist", "right_wrist", "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle"],
    [[5, 6], [5, 11], [6, 12], [11, 12], [5, 7], [7, 9], [6, 8], [8, 10], [11, 13], [13, 15], [12, 14], [14, 16],
      [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6]],
  ),
  // MediaPipe Pose / Holistic (33 landmarks)
  mp33: fmt(
    ["nose", "left_eye_inner", "left_eye", "left_eye_outer", "right_eye_inner", "right_eye", "right_eye_outer", "left_ear",
      "right_ear", "mouth_left", "mouth_right", "left_shoulder", "right_shoulder", "left_elbow", "right_elbow", "left_wrist",
      "right_wrist", "left_pinky", "right_pinky", "left_index", "right_index", "left_thumb", "right_thumb", "left_hip",
      "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle", "left_heel", "right_heel", "left_foot_index",
      "right_foot_index"],
    [[0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10], [11, 12], [11, 13], [13, 15],
      [15, 17], [15, 19], [15, 21], [17, 19], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20], [11, 23],
      [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28], [27, 29], [28, 30], [29, 31], [30, 32], [27, 31], [28, 32]],
  ),
};

// Is the left / right of this person KNOWN? A body's left and right are told from its head and trunk: the model
// must see the head (nose, an eye or an ear) AND at least one shoulder, surely enough. A forearm or a hand alone has no
// left or right: the model then still names its points "left_…" / "right_…", but that is a guess (and it flips), so it
// is drawn as "side unknown" and never as a side. One rule for the drawing, the hands, the angles and the CSV.
export function sideKnown(p, minConf) {
  const names = SKELETONS[p.fmt].names;
  const seen = (re) => names.some((n, i) => re.test(n) && p.kpts[i] && p.kpts[i][2] >= minConf);
  return seen(/^(nose|left_eye|right_eye|left_ear|right_ear)$/) && seen(/^(left|right)_shoulder$/);
}

// MediaPipe's 21 hand points.
export const HAND21_NAMES = ["wrist", "thumb_cmc", "thumb_mcp", "thumb_ip", "thumb_tip", "index_finger_mcp", "index_finger_pip",
  "index_finger_dip", "index_finger_tip", "middle_finger_mcp", "middle_finger_pip", "middle_finger_dip", "middle_finger_tip",
  "ring_finger_mcp", "ring_finger_pip", "ring_finger_dip", "ring_finger_tip", "pinky_mcp", "pinky_pip", "pinky_dip", "pinky_tip"];
export const HAND21 = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
