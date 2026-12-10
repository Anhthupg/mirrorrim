#!/usr/bin/env node
// Test of "remember the last 90 seconds" (js/memory.js) in headless Chrome with FAKE cameras and microphone:
//
//   node tools/memory_smoke.mjs [seconds kept, default 10 (the app's ?memkeep=); 90 = the real thing] [url] [out dir]
//
// Opens the app with 2 fake cameras and the skeleton on, picks the fake microphone and "whole screen", then:
// the save key while remembering is off → "nothing saved" (no files); remembering on (folder asked at that click) →
// runs a few seconds longer than it keeps; "Use a pedal…" → a key the app uses is refused, → is learned; → saves (a
// held key once more → ignored); a normal recording while remembering still works; turning it off empties it. Then the
// saved files: one per view + sound + whole screen + skeleton + log, each named last<N>s; each video starts at 0 with a
// key frame, decodes without error (ffmpeg), lasts the kept seconds (at most ~1.2 s more, never less); the log's
// start_ms / stop_ms sit at the signal minus the kept seconds; the skeleton lines fall inside; a saved view plays in
// Chrome. The gesture cannot be made by a fake camera: its rules are checked by tools/gesture_check.mjs; here only
// that turning it on keeps the skeleton on and the menu's "now" line says, per view, that no person is seen (with the
// picture's measured brightness). Prints ĐẠT / TRƯỢT; exit 1 if any fails. Needs Node 22+, Chrome, ffmpeg.
import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launch, checker, sleep, LIB } from "./cdp.mjs";

const K = Number(process.argv[2] || 10);
const URL0 = process.argv[3] || "http://127.0.0.1:8770/";
const OUT = process.argv[4] || mkdtempSync(join(tmpdir(), "mirrorrim-memory-"));
const { check, failed } = checker();
const { ev, logs, done, files } = await launch({ port: 9343, cameras: 2, folder: "mem" });

const url = new URL(URL0);
url.search = `?reset=1&auto=2&pose=1&memkeep=${K}`;
await ev(`location.href = ${JSON.stringify(url.href)}`);
await sleep(7000);
const key = (k, extra = {}) => ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(k)}, bubbles: true, ...${JSON.stringify(extra)} }))`);
const text = (sel) => ev(`document.querySelector(${JSON.stringify(sel)})?.textContent || ""`);
const shown = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !!e && !e.hidden; })()`);

check("2 góc đang chạy, có mục nhớ trong menu", (await ev(`document.querySelectorAll(".slot .st.live").length`)) === 2 && (await shown(".membox")));
await ev(`(() => { const s = document.querySelector(".micsel"); s.value = s.options[1].value; s.dispatchEvent(new Event("change")); })()`);
await ev(`(() => { const b = document.querySelector(".capbox .chip.wide"); if (!b.classList.contains("on")) b.click(); })()`); // whole screen
await sleep(2500);

// 1) the save key while remembering is off
await key("l");
await sleep(400);
check("phím lưu khi nhớ đang tắt → báo trên sân khấu, không lưu gì", /tắt|off/i.test(await text(".toast")) && (await shown(".toast")) && /tắt|off/i.test(await text(".memlast")),
  `${await text(".toast")} | ${await text(".memlast")}`);

// 1b) the save key acts even when a list or slider has the focus (a pedal's key must not move them), never while typing text
const lastMs = () => ev(`import("./js/store.js").then((m) => m.getState().memLast?.ms ?? null)`);
const keyOn = (sel, k) => ev(`(() => { const t = document.querySelector(${JSON.stringify(sel)}); t.focus();
  const e = new KeyboardEvent("keydown", { key: ${JSON.stringify(k)}, bubbles: true, cancelable: true }); t.dispatchEvent(e); return e.defaultPrevented; })()`);
let m0 = await lastMs();
const prevSel = await keyOn("select.camsel", "l");
await sleep(200);
const m1 = await lastMs();
const prevRange = await keyOn("input[type=range]", "l");
await sleep(200);
const m2 = await lastMs();
check("phím lưu khi đang chọn ở danh sách hay thanh trượt: vẫn ra dấu, danh sách / thanh trượt không nhận phím", prevSel && prevRange && m1 !== m0 && m2 !== m1, `${m0} → ${m1} → ${m2}`);
// a text box (the phone code box is only in the page while pairing: the test puts a plain one in for this check)
await ev(`(() => { if (!document.querySelector("input.paste")) { const i = document.createElement("input"); i.type = "text"; i.className = "paste"; document.body.append(i); } })()`);
const typed = await keyOn("input.paste", "l");
await sleep(200);
check("đang gõ chữ (ô dán mã): phím lưu là chữ, không ra dấu", !typed && (await lastMs()) === m2);
await ev(`document.activeElement.blur()`);

// 2) on: the folder is asked at this click
await ev(`document.querySelector(".memtoggle").click()`, { gesture: true });
await sleep(1500);
check("bật nhớ: nút đổi, dòng trạng thái đang nhớ 2 góc + tiếng + cả màn hình", /Tắt|Stop/.test(await text(".memtoggle")) && /2 góc.*tiếng.*cả màn hình/.test(await text(".memlive")),
  await text(".memlive"));

// 3) learning the pedal's key
await ev(`document.querySelector(".memkeyrow button").click()`);
await sleep(200);
await key("g");
await sleep(200);
const taken = await text(".memlearning");
await key("ArrowRight");
await sleep(300);
check("gán bàn đạp: phím G (bố cục lưới) bị từ chối, → được nhận; nút lưu ghi →", /G/.test(taken) && /khác|another/.test(taken)
  && (await text("kbd.memkey")) === "→" && (await text(".memsave")).includes("→") && !(await shown(".memlearning")), `${taken} | ${await text("kbd.memkey")}`);

// 4) wait until more than K seconds are kept
const waitMs = (K + 4) * 1000;
await sleep(waitMs);
const live = await text(".memlive");
check(`sau ${K + 5} s: đủ ${K} giây, có số MB`, new RegExp(`đủ ${K} giây`).test(live) && /\d+ MB/.test(live), live);

// 5) save with the learned key (a held key, sent again as a repeat, is ignored)
// every text the stage message shows, from before the key press (a save can take under 300 ms)
await ev(`(() => { const t = document.querySelector(".toast"); window.__toasts = [];
  new MutationObserver(() => { if (!t.hidden) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true, attributes: true }); })()`);
const appMs = () => ev(`import("./js/clock.js").then((m) => m.ms())`); // the app's own clock (same module, through the import map)
const sigBefore = await appMs();
await key("ArrowRight");
await key("ArrowRight", { repeat: true });
for (let k = 0; k < 40 && !/✓|Không|Not/.test(await text(".toast")); k++) await sleep(250);
const seen = [...new Set(await ev(`window.__toasts`))];
check("lưu bằng → : sân khấu báo đang lưu rồi đã lưu", seen.some((x) => /Đang lưu|Saving/.test(x)) && /✓/.test(await text(".toast")), seen.join(" → "));
check("dòng lần lưu cuối: bằng phím", /phím|key/.test(await text(".memlast")), await text(".memlast"));

// 6) a normal recording while remembering still works
await ev(`document.querySelector("button.rec").click()`, { gesture: true });
await sleep(3000);
await ev(`document.querySelector("button.rec").click()`);
await sleep(3000);

// 7) the gesture turns the skeleton on with it; off clears the memory
await ev(`document.querySelector(".gest + button").click()`);
await sleep(300);
check("bật cử chỉ: nút đổi, nhận diện vẫn bật, không cảnh báo", /Đang bật|on ·/.test(await text(".gest + button")) && !(await shown(".membox .warn")) && (await ev(`document.querySelector("button.on")?.length !== 0`)));
await sleep(2200); // the menu's "now" line is refreshed once a second
const gnow = await text(".gnow");
// a fake camera shows a test pattern, no person: each view says so, with its measured brightness
check("dòng \"Lúc này\": mỗi góc nói chưa thấy người, kèm độ sáng đo được", /Góc 1: chưa thấy người · độ sáng \d+%/.test(gnow) && /Góc 2: chưa thấy người · độ sáng \d+%/.test(gnow), gnow);
await ev(`document.querySelector(".memtoggle").click()`);
await sleep(500);
check("tắt nhớ: không còn giữ gì", /Đang tắt|Off/.test(await text(".memlive")), await text(".memlive"));
const gOn = () => ev(`document.querySelector(".gest + button").classList.contains("on")`);
check("tắt nhớ thì cử chỉ tắt theo (không còn gì để lưu)", !(await gOn()));
await ev(`document.querySelector(".gest + button").click()`, { gesture: true });
await sleep(1500);
check("bật cử chỉ khi nhớ đang tắt: nhớ bật theo", (await gOn()) && /Đang nhớ|Remembering/.test(await text(".memlive")), await text(".memlive"));
await ev(`document.querySelector(".memtoggle").click()`);
await sleep(500);

// ---- the files ----
const names = await files(OUT);
const W = `last${K}s`;
const mine = (re) => names.filter((n) => n.includes(`_${W}_`) && re.test(n));
const views = mine(/_view\d_.*\.webm$/);
const audio = mine(/_audio_.*\.webm$/);
const screen = mine(/_screen\.webm$/);
const skel = mine(/_skeleton\.jsonl$/);
const logF = mine(/_log\.json$/);
check(`file ${W}: 2 góc + tiếng + cả màn hình + khung xương + nhật ký`, views.length === 2 && audio.length === 1 && screen.length === 1 && skel.length === 1 && logF.length === 1,
  names.filter((n) => n.includes(W)).length + " file");
check("bản ghi thường trong lúc nhớ vẫn có đủ file", names.filter((n) => !n.includes(W) && /_view\d_.*\.webm$/.test(n)).length === 2);

const ff = (args) => execFileSync("ffprobe", ["-v", "error", ...args]).toString().trim();
const decodeErrors = (f) => {
  const out = execFileSync("ffmpeg", ["-v", "error", "-i", join(OUT, f), "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"] }).toString();
  return out.split("\n").filter((l) => l && !/Error parsing Opus packet header/.test(l)); // Chrome's own files show that line too
};
for (const f of [...views, ...audio, ...screen]) {
  const pts = ff(["-show_entries", "packet=pts_time", "-of", "csv=p=0", join(OUT, f)]).split("\n").map(Number).filter((x) => !Number.isNaN(x)).sort((a, b) => a - b);
  const len = pts[pts.length - 1] - pts[0];
  const hasVideo = !/_audio_/.test(f);
  const firstKey = hasVideo ? ff(["-select_streams", "v:0", "-show_entries", "frame=key_frame", "-read_intervals", "%+#1", "-of", "csv=p=0", join(OUT, f)]).split("\n")[0] === "1" : true;
  let errs = [];
  try { errs = decodeErrors(f); } catch (e) { errs = [String(e.stderr || e)]; }
  // never shorter than asked (one frame of rounding: 40 ms), at most a key-frame interval + the frames brought by the save
  check(`${f.split(`_${W}_`)[1]}: bắt đầu ở 0${hasVideo ? ", khung đầu là khung chính" : ""}, dài ${K}–${K + 1.3} s (không ngắn hơn), giải nén không lỗi`,
    pts[0] < 0.1 && firstKey && len >= K - 0.04 && len <= K + 1.3 && !errs.length, `dài ${len.toFixed(2)} s${errs.length ? " · " + errs.slice(0, 2).join(" ; ") : ""}`);
}

const L = JSON.parse(readFileSync(join(OUT, logF[0]), "utf8"));
const C = L.clip;
const vid = C.files.filter((f) => f.file && /webm$/.test(f.file));
// start_ms = the recorder's start event + the first frame's time: the start event may come late (measured for
// recordings: up to ~300 ms for the whole screen), so the logged start may read up to that much late
const startsOk = vid.every((f) => f.start_ms <= C.signal_ms - K * 1000 + 350 && f.start_ms >= C.signal_ms - K * 1000 - 1300);
const stopsOk = vid.every((f) => f.stop_ms <= C.signal_ms + 1000 && f.stop_ms >= C.signal_ms - 800);
check("nhật ký: bằng phím, mỗi file có start_ms ≈ tín hiệu − giữ, stop_ms ≈ tín hiệu, cùng số bản", C.via === "key" && vid.length === 4 && startsOk && stopsOk
  && C.signal_ms >= sigBefore && C.signal_ms <= sigBefore + 500 && L.build && C.asked_ms === K * 1000,
  `tín hiệu ${C.signal_ms} · ` + vid.map((f) => `${f.kind}${f.view || ""} ${f.start_ms - C.signal_ms}…${f.stop_ms - C.signal_ms}`).join(", "));
const lines = readFileSync(join(OUT, skel[0]), "utf8").trim().split("\n").map((x) => JSON.parse(x));
const first = Math.min(...vid.map((f) => f.start_ms));
check("khung xương: header + dòng của 2 góc, đều nằm trong đoạn đã lưu", lines[0].type === "header" && lines[0].last_seconds?.kept_ms === K * 1000
  && new Set(lines.slice(1).map((x) => x.view)).size === 2 && lines.slice(1).every((x) => x.ms >= first && x.ms <= C.signal_ms), `${lines.length - 1} dòng`);
// the clip's log is written during the save: it has what came before (mem, memKey, both memSave); "memSaved" comes
// after it, so it is in the next log (the normal recording made after the save)
const recLog = names.filter((n) => !n.includes(W) && /_log\.json$/.test(n)).map((n) => JSON.parse(readFileSync(join(OUT, n), "utf8")))[0];
// memSave: 3 while off (the key, then the key with a list and a slider focused: step 1b), then the save with →
check("nhật ký: đoạn lưu có mem / memKey / 4 lần memSave (3 lúc nhớ tắt, 1 lần lưu bằng →); nhật ký ghi thường sau đó có memSaved",
  ["mem", "memKey"].every((t) => L.entries.some((e) => e.type === t)) && L.entries.filter((e) => e.type === "memSave").length === 4
  && L.entries.filter((e) => e.type === "memSave").at(-1).key === "→"
  && !!recLog?.entries.some((e) => e.type === "memSaved" && e.via === "key" && e.files?.length === 6));

// a saved view plays in Chrome (decoded by the browser itself, to its end)
const b64 = readFileSync(join(OUT, views[0])).toString("base64");
const play = await ev(`(async () => { const b = await (await fetch("data:video/webm;base64,${b64}")).blob(); const v = document.createElement("video"); v.muted = true;
  v.src = URL.createObjectURL(b); await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error("video error " + v.error?.code)); });
  const w = v.videoWidth; v.playbackRate = 16; await v.play(); await new Promise((r) => { v.onended = r; setTimeout(r, (${K} / 16 + 4) * 1000); });
  return { w, t: Math.round(v.currentTime * 10) / 10, ended: v.ended }; })()`);
check("một file góc đã lưu phát được trong Chrome tới cuối", play.w > 0 && play.t >= K - 0.5, JSON.stringify(play));

const bad = logs.filter((l) => !LIB.test(l));
check("console sạch", !bad.length, bad.join(" ; "));
console.log(`\nFile ở: ${OUT}`);
done(failed() ? 1 : 0);
