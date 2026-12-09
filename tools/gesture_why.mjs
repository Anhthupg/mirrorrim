#!/usr/bin/env node
// Why was the countdown gesture (js/gesture.js: forearms crossed in an X above the head) seen or not, in a SAVED
// skeleton file (…_skeleton.jsonl of a recording, or …_last90s_skeleton.jsonl):
//
//   node tools/gesture_why.mjs <file.jsonl> [confidence threshold, default 0.5 = the menu's default]
//
// For each view: how many frames stopped at each step (no person, no shoulders, no head, an arm point unsure, not
// crossed, crossed below the top of the head, X seen), the model's confidence for each elbow and wrist (median and
// best), the room above the top of the head (median, in person sizes; under ROOM_MIN the raised wrists are likely
// outside the picture), and the longest run of frames with the X (a gap of 0.5 s or more ends a run, as in the app).
// It runs the app's own explain() on the file's points: the same rule as live, nothing re-implemented.
import { readFileSync } from "node:fs";
import { GESTURES, STEPS, ROOM_MIN, GAP_MS, best } from "../js/gesture.js";

const [file, c0] = process.argv.slice(2);
if (!file) { console.error("Dùng: node tools/gesture_why.mjs <file khung xương .jsonl> [ngưỡng, mặc định 0.5]"); process.exit(2); }
const minConf = Number(c0 || 0.5);
const G = GESTURES.find((g) => g.id === "x_over_head");
const WORDS = {
  no_person: "không thấy người", no_shoulders: "chưa chắc hai vai", no_head: "không thấy đầu", no_arms: "thiếu điểm tay (dưới ngưỡng)",
  not_crossed: "đủ tay, chưa bắt chéo", below_head: "bắt chéo nhưng thấp hơn đỉnh đầu", ok: "THẤY CHỮ X",
};
const lines = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const head = lines[0]?.type === "header" ? lines.shift() : null;
const median = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const f2 = (x) => (x === null ? "–" : x.toFixed(2));

console.log(`File: ${file}${head ? ` · bản ${head.build || "?"}` : ""} · ngưỡng ${minConf} · ${lines.length} khung`);
const views = [...new Set(lines.map((l) => l.view))].sort((a, b) => a - b);
for (const v of views) {
  const L = lines.filter((l) => l.view === v).sort((a, b) => a.ms - b.ms);
  const count = Object.fromEntries(STEPS.map((s) => [s, 0]));
  const conf = { left_elbow: [], left_wrist: [], right_elbow: [], right_wrist: [] };
  const rooms = [];
  let run = null;
  let longest = 0;
  for (const l of L) {
    const e = best(G, l.people || [], minConf);
    count[e.why] += 1;
    if (e.conf) for (const k of Object.keys(conf)) conf[k].push(e.conf[k]);
    if (e.room !== null && e.room !== undefined) rooms.push(e.room);
    if (e.why === "ok") {
      if (!run || l.ms - run.last >= GAP_MS) run = { start: l.ms, last: l.ms };
      run.last = l.ms;
      longest = Math.max(longest, run.last - run.start);
    }
  }
  const span = L.length ? ((L[L.length - 1].ms - L[0].ms) / 1000).toFixed(1) : "0";
  console.log(`\nGóc ${v} (${L[0]?.camera || "?"}) · ${L.length} khung trong ${span} s`);
  for (const s of STEPS) if (count[s]) console.log(`  ${WORDS[s].padEnd(34)} ${String(count[s]).padStart(5)} khung  (${Math.round((100 * count[s]) / L.length)}%)`);
  console.log("  độ tin cậy của model (giữa / cao nhất):");
  for (const [k, a] of Object.entries(conf)) console.log(`    ${k.padEnd(12)} ${f2(median(a))} / ${f2(a.length ? Math.max(...a) : null)}`);
  const rm = median(rooms);
  console.log(`  chỗ trên đỉnh đầu (giữa): ${rm === null ? "– (chưa thấy đầu và vai)" : `${f2(rm)} cỡ người${rm < ROOM_MIN ? ` < ${ROOM_MIN}: có lẽ tay giơ lên ra ngoài khung → lùi xa camera` : ""}`}`);
  console.log(`  giữ chữ X lâu nhất: ${(longest / 1000).toFixed(1)} s (cần ${G.holdMs / 1000} s)`);
}
