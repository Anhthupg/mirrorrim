#!/usr/bin/env node
// Checks the pure hand de-duplication of js/hands.js both ways (no browser, no camera):
//   dedupe: one hand found twice → kept once (the surer / nearer one); two real hands → both kept
//   and nothing else: no side is invented or carried over from earlier frames (there is no such function)
//   node tools/hands_check.mjs     → prints ĐẠT / TRƯỢT, exit code 1 if any fails
import * as H from "../js/hands.js";
const { dedupe } = H;

// a synthetic 21-point hand: wrist at (x, y), fingers spread upward, size s
const hand = (x, y, s, extra = {}) => ({
  pts: Array.from({ length: 21 }, (_, k) => (k === 0 ? [x, y] : [x + ((k % 5) - 2) * 0.25 * s, y - (0.6 + Math.floor(k / 5) * 0.2) * s])),
  ...extra,
});
const results = [];
const check = (name, ok) => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}`); };

// dedupe
const a = hand(500, 400, 100, { side: "L", sideFrom: "mediapipe", label: "Left", score: 0.62 });
const aTwin = hand(503, 398, 100, { side: "R", sideFrom: "mediapipe", label: "Right", score: 0.55 }); // same hand, other label
const b = hand(900, 420, 100, { side: "R", sideFrom: "mediapipe", label: "Right", score: 0.9 });
let r = dedupe([a, aTwin]);
check("cùng một tay tìm ra hai lần → giữ một (tay có nhãn MediaPipe chắc hơn)", r.length === 1 && r[0].score === 0.62);
r = dedupe([a, b]);
check("hai tay thật cách xa → giữ cả hai", r.length === 2);
const viaL = hand(500, 400, 100, { side: "L", sideFrom: "body", score: 0.8, near: 0.30 });
const viaR = hand(502, 401, 100, { side: "R", sideFrom: "body", score: 0.9, near: 0.05 });
r = dedupe([viaL, viaR]);
check("hai cổ tay cùng bắt một tay → giữ tay gần cổ tay của thân hơn", r.length === 1 && r[0].side === "R");

// two detections of one hand with different shapes (one squashed) but the same wrist → one hand
const full = hand(500, 400, 100, { side: null, sideFrom: "body", score: 0.7, near: 0.1 });
const squashed = hand(510, 395, 60, { side: null, sideFrom: "body", score: 0.6, near: 0.2 });
r = dedupe([full, squashed]);
check("cùng cổ tay, hình khác nhau (ảnh 6) → một tay", r.length === 1 && r[0].score === 0.7);
check("không còn hàm giữ bên cũ (không bịa bên từ khung trước)", !("keepSides" in H));
process.exit(results.every(Boolean) ? 0 : 1);
