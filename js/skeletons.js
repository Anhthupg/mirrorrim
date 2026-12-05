// Skeleton formats (registry). A detector tags each person with a format; the overlay draws from here and the
// hand search finds wrists and elbows from here. A new detector with new points = a new entry here.
export const SKELETONS = {
  // YOLO11-pose (COCO): 0 nose, 1–2 eyes, 3–4 ears, 5–6 shoulders, 7–8 elbows, 9–10 wrists, 11–12 hips,
  // 13–14 knees, 15–16 ankles.
  coco17: {
    lines: [[5, 6], [5, 11], [6, 12], [11, 12], [5, 7], [7, 9], [6, 8], [8, 10], [11, 13], [13, 15], [12, 14], [14, 16],
      [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6]],
    left: new Set([1, 3, 5, 7, 9, 11, 13, 15]),
    arms: [[9, 7, "L"], [10, 8, "R"]], // [wrist, elbow, side]
  },
  // MediaPipe Pose / Holistic: 0 nose, 1–6 eyes, 7–8 ears, 9–10 mouth, 11–12 shoulders, 13–14 elbows, 15–16 wrists,
  // 17–18 little finger, 19–20 index finger, 21–22 thumb, 23–24 hips, 25–26 knees, 27–28 ankles, 29–30 heels,
  // 31–32 toes.
  mp33: {
    lines: [[0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10], [11, 12], [11, 13], [13, 15],
      [15, 17], [15, 19], [15, 21], [17, 19], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20], [11, 23],
      [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28], [27, 29], [28, 30], [29, 31], [30, 32], [27, 31], [28, 32]],
    left: new Set([1, 2, 3, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31]),
    arms: [[15, 13, "L"], [16, 14, "R"]],
  },
};

// MediaPipe's 21 hand points: 0 wrist, 1–4 thumb, 5–8 index, 9–12 middle, 13–16 ring, 17–20 little finger.
export const HAND21 = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
