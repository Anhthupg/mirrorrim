#!/usr/bin/env node
// Is MediaPipe's own left/right guess for a hand (the `label` in the skeleton file) right on THIS app's pictures?
// Measured, not assumed: on every frame where the side is KNOWN from the body (js/skeletons.js sideKnown: the head and
// a shoulder seen, the hand found at that body's wrist), the label is compared with the body's side, as written and
// swapped (MediaPipe's documents disagree on whether an un-mirrored picture, as this app gives it, swaps the label).
// Prints counts and shares with a 95% range per band of MediaPipe's own probability (score). It decides nothing: the
// numbers say how far the label could be trusted when no body is seen; the label is still never used as a side.
//
//   node tools/handedness_check.mjs <file_skeleton.jsonl> [more files …] [--conf 0.5]
//   node tools/handedness_check.mjs --self-test     → checks this tool both ways on made-up lines, exit 1 if wrong
//
// Files recorded with versions before 6 Dec 2026 (evening) have no label on hands found at a wrist: record a minute
// again (the whole body in the picture, both hands moving) to have something to compare.
import { readFileSync } from "node:fs";
import { sideKnown } from "../js/skeletons.js";

const BANDS = [[0.5, 0.7], [0.7, 0.9], [0.9, 1.0001]];

// 95% range of a share (Wilson), so a small count does not read as certain.
function wilson(k, n) {
  if (!n) return [null, null];
  const z = 1.96, p = k / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

// lines (parsed .jsonl, header excluded) → counts
export function tally(lines, minConf = 0.5) {
  const bands = BANDS.map(([lo, hi]) => ({ lo, hi, n: 0, same: 0 }));
  let unknownWithLabel = 0, unknownSure = 0, knownNoLabel = 0;
  for (const l of lines) {
    const bodyKnown = (l.people || []).length > 0 && sideKnown(l.people[0], minConf);
    for (const h of l.hands || []) {
      const guess = h.label === "Left" ? "L" : h.label === "Right" ? "R" : null;
      const truth = h.side_from === "body" && bodyKnown && (h.side === "L" || h.side === "R") ? h.side : null;
      if (!truth) {
        if (guess) { unknownWithLabel++; if ((h.score ?? 0) >= 0.9) unknownSure++; }
        continue;
      }
      if (!guess || h.score == null) { knownNoLabel++; continue; }
      const b = bands.find((x) => h.score >= x.lo && h.score < x.hi);
      if (!b) continue;
      b.n++;
      if (guess === truth) b.same++;
    }
  }
  return { bands, unknownWithLabel, unknownSure, knownNoLabel };
}

const pct = (x) => (x == null ? "–" : `${(100 * x).toFixed(0)}%`);

function report(t) {
  const out = [];
  const all = t.bands.reduce((s, b) => ({ n: s.n + b.n, same: s.same + b.same }), { n: 0, same: 0 });
  out.push("Nhãn trái/phải của MediaPipe so với bên biết chắc từ thân / MediaPipe's label vs the side known from the body");
  out.push("score (xác suất MediaPipe tự cho)   số tay   đúng như ghi (95%)        đúng nếu đảo (95%)");
  for (const b of [...t.bands, { lo: 0.5, hi: 1, n: all.n, same: all.same, total: true }]) {
    const [a0, a1] = wilson(b.same, b.n), [s0, s1] = wilson(b.n - b.same, b.n);
    const name = b.total ? "tất cả / all" : `${b.lo.toFixed(1)}–${Math.min(1, b.hi).toFixed(1)}`;
    out.push(`  ${name.padEnd(33)}${String(b.n).padStart(7)}   ${b.n ? `${pct(b.same / b.n)} (${pct(a0)}–${pct(a1)})` : "–"}`.padEnd(68)
      + (b.n ? `${pct((b.n - b.same) / b.n)} (${pct(s0)}–${pct(s1)})` : "–"));
  }
  out.push(`Tay biết bên nhưng không có nhãn (file cũ, Holistic): ${t.knownNoLabel}`);
  out.push(`Tay KHÔNG biết bên mà MediaPipe có nhãn: ${t.unknownWithLabel} (score ≥ 0,9: ${t.unknownSure}) — số tay nhãn này có thể giúp, nếu bảng trên cho thấy nó đáng tin`);
  if (!all.n) out.push("→ Chưa có gì để so: cần một đoạn ghi bằng bản mới (từ tối 6/12/2026), thấy cả người (đầu, vai) và hai bàn tay.");
  return out.join("\n");
}

function selfTest() {
  // a COCO body with head and shoulders seen, and hands found at its wrists, labelled as given
  const kpts = Array.from({ length: 17 }, (_, k) => [100 + k, 100 + k, 0.9]);
  const line = (labelFor, score = 0.95) => ({ people: [{ fmt: "coco17", kpts }], hands: ["L", "R"].map((s) => ({
    side: s, side_from: "body", label: labelFor(s), score, pts: [] })) });
  const asIs = (s) => (s === "L" ? "Left" : "Right");
  const swapped = (s) => (s === "L" ? "Right" : "Left");
  const results = [];
  const check = (name, ok) => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}`); };
  let t = tally(Array.from({ length: 50 }, () => line(asIs)));
  check("nhãn đúng như ghi → 100% 'đúng như ghi'", t.bands[2].n === 100 && t.bands[2].same === 100);
  t = tally(Array.from({ length: 50 }, () => line(swapped)));
  check("nhãn ngược → 0% 'đúng như ghi' (100% nếu đảo)", t.bands[2].n === 100 && t.bands[2].same === 0);
  t = tally([line(asIs, 0.6), line(asIs, 0.8)]);
  check("chia đúng theo score", t.bands[0].n === 2 && t.bands[1].n === 2 && t.bands[2].n === 0);
  const headless = { people: [{ fmt: "coco17", kpts: kpts.map((k, i) => (i <= 6 ? [k[0], k[1], 0.1] : k)) }],
    hands: [{ side: "L", side_from: "body", label: "Left", score: 0.95, pts: [] }] };
  t = tally([headless]);
  check("không thấy đầu → không tính là biết bên (không so)", t.bands.every((b) => b.n === 0) && t.unknownWithLabel === 1);
  t = tally([{ people: [], hands: [{ side: null, side_from: "mediapipe", label: "Left", score: 0.97, pts: [] }] }]);
  check("tay không có thân → chỉ đếm 'không biết bên'", t.bands.every((b) => b.n === 0) && t.unknownSure === 1);
  t = tally([{ people: [{ fmt: "coco17", kpts }], hands: [{ side: "L", side_from: "body", score: 0.9, pts: [] }] }]);
  check("file cũ không có nhãn → không so, đếm riêng", t.knownNoLabel === 1 && t.bands.every((b) => b.n === 0));
  const [lo, hi] = wilson(5, 5);
  check("5/5 không đọc thành chắc chắn (khoảng 95% dưới 100%)", hi === 1 && lo < 0.6);
  process.exit(results.every(Boolean) ? 0 : 1);
}

const args = process.argv.slice(2);
if (args.includes("--self-test")) selfTest();
else {
  const ci = args.indexOf("--conf");
  const minConf = ci >= 0 ? Number(args[ci + 1]) : 0.5;
  const files = args.filter((a, i) => !a.startsWith("--") && (ci < 0 || i !== ci + 1));
  if (!files.length || files.some((f) => !f.endsWith(".jsonl")) || !(minConf > 0 && minConf < 1)) {
    console.error("Dùng / usage: node tools/handedness_check.mjs <file_skeleton.jsonl> [more …] [--conf 0.5] | --self-test");
    process.exit(1);
  }
  const lines = files.flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)))
    .filter((l) => l.type !== "header");
  console.log(report(tally(lines, minConf)));
}
