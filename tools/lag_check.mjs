#!/usr/bin/env node
// Does "remember the last 90 seconds" (js/memory.js) slow the skeleton detection down? Measured, not guessed
// (9/12/2026: «có vẻ tracking rất lag, là do bật 90s hả?»). A headless Chrome with ONE fake camera runs the app with the
// skeleton detection on, in phases of PHASE_S seconds each:
//   1 detection only · 2 + memory on · 3 + memory + the gesture · 4 memory off again
// and reads, once a second, the app's own detection rate (the menu's "N frames/s" under Pose detection) and the CPU
// used by all of that Chrome's processes (ps; 100% = one core). The fake camera shows a test pattern, not a person:
// this measures the cost of the work, not how well a person is seen.
//
//   node tools/lag_check.mjs [seconds per phase, default 12] [resolution, default 1280x720] [url]
//
// The numbers are this computer's (the one running the test); the same app on another computer differs. To see it on
// your own computer: the menu's Pose detection line shows the frames/s live; turn the memory on and off and watch it.
import { execFileSync } from "node:child_process";
import { launch, sleep } from "./cdp.mjs";

const PHASE_S = Number(process.argv[2] || 12);
const RES = process.argv[3] || "1280x720";
const url = new URL(process.argv[4] || "http://127.0.0.1:8770/");
url.search = "?reset=1&auto=1&pose=1";
const { ev, done, prof } = await launch({ port: 9339, cameras: 1, folder: "lag" });

// % of one core, summed over the test Chrome's processes (found by their profile folder; "ps -A" takes seconds here)
const cpu = () => {
  let pids = "";
  try { pids = execFileSync("pgrep", ["-f", prof], { encoding: "utf8" }).trim().split("\n").join(","); } catch { return 0; }
  const out = execFileSync("ps", ["-o", "%cpu=", "-p", pids], { encoding: "utf8" });
  return out.split("\n").reduce((a, l) => a + (parseFloat(l) || 0), 0);
};
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };

await ev(`location.href = ${JSON.stringify(url.href)}`);
await sleep(6000);
await ev(`(() => { const s = [...document.querySelectorAll("select")].find((x) => [...x.options].some((o) => o.value === ${JSON.stringify(RES)})); if (s) { s.value = ${JSON.stringify(RES)}; s.dispatchEvent(new Event("change")); } })()`);
const poseLine = () => ev(`[...document.querySelectorAll("p.muted.small")].map((p) => p.textContent).find((t) => /khung\\/giây|frames\\/s/.test(t)) || ""`);
for (let k = 0; k < 40 && !/khung\/giây|frames\/s/.test(await poseLine()); k++) await sleep(500);
const camLine = await ev(`document.querySelector(".slot .st")?.textContent || ""`);
console.log(`Máy này · 1 camera giả ${camLine} · ${await poseLine()}`);

async function phase(name) {
  const t0 = Date.now();
  const fps = [];
  const c = [];
  await sleep(2000); // let it settle
  while (Date.now() - t0 < PHASE_S * 1000) {
    await sleep(1000);
    const m = (await poseLine()).match(/(\d+) (?:khung\/giây|frames\/s)/);
    if (m) fps.push(Number(m[1]));
    c.push(cpu());
  }
  const mem = await ev(`document.querySelector(".memlive")?.textContent || ""`);
  console.log(`${name.padEnd(34)} nhận diện ${String(median(fps)).padStart(3)} khung/giây (thấp nhất ${Math.min(...fps)}) · CPU ${Math.round(median(c))}% · pha dài ${Math.round((Date.now() - t0) / 1000)} s${/Đang nhớ/.test(mem) ? ` · ${mem}` : ""}`);
  return median(fps);
}

const a = await phase("1 chỉ nhận diện");
await ev(`document.querySelector(".memtoggle").click()`, { gesture: true });
const b = await phase("2 + nhớ 90 giây");
await ev(`document.querySelector(".gest + button").click()`, { gesture: true });
const c2 = await phase("3 + nhớ + cử chỉ");
await ev(`document.querySelector(".memtoggle").click()`);
const d = await phase("4 tắt nhớ (cử chỉ tắt theo)");
const gOff = await ev(`!document.querySelector(".gest + button").classList.contains("on")`);
console.log(`\nNhớ làm nhận diện chậm đi: ${Math.round((100 * (a - b)) / a)}% (pha 1 → 2) · tắt nhớ thì cử chỉ cũng tắt: ${gOff ? "đúng" : "SAI"}`);
await done(gOff ? 0 : 1);
