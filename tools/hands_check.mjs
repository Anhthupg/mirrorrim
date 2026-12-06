#!/usr/bin/env node
// Checks the pure hand-steadying functions of js/hands.js both ways (no browser, no camera):
//   dedupe: one hand found twice → kept once (the surer / nearer one); two real hands → both kept
//   keepSides: a hand near where a hand was keeps that side even if MediaPipe's label flipped; a hand far away keeps
//              its own label; body-sided hands are never changed; two new hands never take the same old one
//   node tools/hands_check.mjs     → prints ĐẠT / TRƯỢT, exit code 1 if any fails
import { dedupe, keepSides } from "../js/hands.js";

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
check("cùng một tay tìm ra hai lần → giữ một (tay chắc hơn)", r.length === 1 && r[0].score === 0.62);
r = dedupe([a, b]);
check("hai tay thật cách xa → giữ cả hai", r.length === 2);
const viaL = hand(500, 400, 100, { side: "L", sideFrom: "body", score: 0.8, near: 0.30 });
const viaR = hand(502, 401, 100, { side: "R", sideFrom: "body", score: 0.9, near: 0.05 });
r = dedupe([viaL, viaR]);
check("hai cổ tay cùng bắt một tay → giữ tay gần cổ tay của thân hơn", r.length === 1 && r[0].side === "R");

// keepSides
const before = [hand(500, 400, 100, { side: "L", sideFrom: "mediapipe" })];
const flipped = hand(520, 410, 100, { side: "R", sideFrom: "mediapipe", label: "Right" }); // moved 22 px, label flipped
r = keepSides([flipped], before);
check("tay gần chỗ cũ, nhãn MediaPipe đổi → giữ bên cũ (tracked), nhãn gốc còn", r[0].side === "L" && r[0].sideFrom === "tracked" && r[0].label === "Right");
const far = hand(1000, 400, 100, { side: "R", sideFrom: "mediapipe", label: "Right" });
r = keepSides([far], before);
check("tay ở xa → giữ nhãn của chính nó", r[0].side === "R" && r[0].sideFrom === "mediapipe");
const bodyHand = hand(505, 400, 100, { side: "R", sideFrom: "body" });
r = keepSides([bodyHand], before);
check("tay có thân xác định bên → không bị đổi", r[0].side === "R" && r[0].sideFrom === "body");
const two = [hand(510, 400, 100, { side: "R", sideFrom: "mediapipe" }), hand(540, 400, 100, { side: "R", sideFrom: "mediapipe" })];
r = keepSides(two, before);
check("hai tay mới không cùng nhận một tay cũ", r.filter((h) => h.sideFrom === "tracked").length === 1 && r[0].sideFrom === "tracked");
check("không có gì trước đó → không đổi gì", keepSides([flipped], [])[0].side === "R");

process.exit(results.every(Boolean) ? 0 : 1);
