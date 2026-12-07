#!/usr/bin/env node
// Smoke test of MirrorriM in headless Chrome with FAKE cameras and a FAKE microphone (never the real ones).
//
//   node tools/smoke.mjs [cameras 1–4, default 4] [url, default http://127.0.0.1:8770/] [out dir]
//
// Opens the app with ?auto=N&pose=1&hands=1, picks a fake microphone, ticks "whole screen", records ~6 s, takes both
// snapshots, stops, copies every saved file to the out dir and checks them: one clean video per view, the sound file,
// the screen video (video + sound), the skeleton file (header + lines from every view), the log (recording.files with
// start_ms / stop_ms), the PNGs, and a clean console. Prints ĐẠT / TRƯỢT per check; exit code 1 if any fails.
// Needs Node 22+ and Google Chrome; ffprobe (optional) checks the codecs.
// Lessons (6/12/2026): with several fake cameras Chrome ignores --use-file-for-fake-video-capture (and it reads .y4m,
// not .mjpeg); a test Chrome left running on the same port makes the next run talk to the OLD one, so the port is
// checked first; the folder picker cannot be clicked headless, so it is replaced by a folder in the origin-private file
// system (only in this test).
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const N = Number(process.argv[2] || 4);
const URL0 = process.argv[3] || "http://127.0.0.1:8770/";
const OUT = process.argv[4] || mkdtempSync(join(tmpdir(), "mirrorrim-smoke-"));
const PORT = 9339;
const CHROME = process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome";
const LIB = /gl_context|Graph successfully|landmark_projection|OpenGL error checking/; // MediaPipe's own info lines
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${detail ? " · " + detail : ""}`); };

try { await fetch(`http://127.0.0.1:${PORT}/json/version`); console.error(`Cổng ${PORT} đang bận: còn một Chrome test cũ, tắt nó trước.`); process.exit(1); } catch { /* free */ }
const prof = mkdtempSync(join(tmpdir(), "mirrorrim-chrome-"));
const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`,
  `--use-fake-device-for-media-stream=device-count=${N}`, "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required",
  "--enable-unsafe-webgpu", "--no-first-run", "--no-default-browser-check", "--window-size=1600,1000", "about:blank"], { stdio: "ignore" });
const exited = new Promise((r) => proc.on("exit", r));
const done = async (code) => { // stop Chrome, wait until it is gone, then remove its temporary profile
  try { proc.kill(); } catch { /* gone */ }
  await Promise.race([exited, sleep(5000)]);
  try { rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* left in the temp folder */ }
  process.exit(code);
};
process.on("uncaughtException", (e) => { console.error(e); done(1); });
process.on("unhandledRejection", (e) => { console.error(e); done(1); });

let list = null;
for (let k = 0; k < 50 && !list; k++) { await sleep(200); try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch { /* starting */ } }
const ws = new WebSocket(list.find((x) => x.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const waits = new Map();
const logs = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); return; }
  if (m.method === "Runtime.consoleAPICalled") logs.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  if (m.method === "Runtime.exceptionThrown") logs.push(`[exception] ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
  if (m.method === "Log.entryAdded") logs.push(`[${m.params.entry.level}] ${m.params.entry.text} ${m.params.entry.url || ""}`);
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id;
  waits.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
for (const d of ["Runtime", "Log", "Page"]) await send(`${d}.enable`);
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.showDirectoryPicker = async () =>
  (await navigator.storage.getDirectory()).getDirectoryHandle("smoke", { create: true });` });

const url = new URL(URL0);
url.search = `?reset=1&auto=${N}&pose=1&hands=1`;
await send("Page.navigate", { url: url.href });
await sleep(7000);
const click = (sel, text = "") => ev(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.textContent.includes(${JSON.stringify(text)})); if (!b) return false; b.click(); return true; })()`);

check(`${N} góc đang chạy`, (await ev(`[...document.querySelectorAll(".slot .st.live")].length`)) === N);
if (N === 2) { // two views lie along the stage's long side (wide window → side by side), as in Final Cut Pro
  const r = await ev(`[...document.querySelectorAll(".tile")].filter((t) => !t.hidden).map((t) => { const b = t.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; })`);
  check("2 góc nằm cạnh nhau theo chiều dài khung", r.length === 2 && r[0][1] === r[1][1] && r[1][0] > r[0][0], JSON.stringify(r));
}
const micOk = await ev(`(() => { const s = document.querySelector(".micsel"); if (!s || s.options.length < 2) return false; s.value = s.options[1].value; s.dispatchEvent(new Event("change")); return true; })()`);
await sleep(2500);
check("micro giả mở được, xử lý giọng nói tắt", micOk && /kHz/.test(await ev(`document.querySelector(".micst").textContent`)) && !/vẫn bật|kept on/.test(await ev(`document.querySelector(".micst").textContent`)));
await ev(`(() => { const b = document.querySelector(".capbox .chip.wide"); if (!b.classList.contains("on")) b.click(); })()`); // whole screen
await click("button.rec");
await sleep(5000);
check("đang ghi", /\d/.test(await ev(`document.querySelector("button.rec").nextElementSibling.textContent`)) && (await ev(`document.querySelector("button.rec").classList.contains("on")`)));
await click(".capbox .shoot.each"); // photo of each view
await sleep(800);
await click(".capbox .shoot.screen"); // photo of the whole screen
await sleep(1500);
await click("button.rec");
await sleep(3500);

// copy the saved files out
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const names = await ev(`(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("smoke"); const o = []; for await (const [n] of d.entries()) o.push(n); return o; })()`);
for (const n of names) {
  const b64 = await ev(`(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("smoke");
    const buf = new Uint8Array(await (await (await d.getFileHandle(${JSON.stringify(n)})).getFile()).arrayBuffer());
    let s = ""; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); return btoa(s); })()`);
  writeFileSync(join(OUT, n), Buffer.from(b64, "base64"));
}
const has = (re) => names.filter((n) => re.test(n));
let probe = null;
try { execFileSync("ffprobe", ["-version"], { stdio: "ignore" }); probe = (f) => execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name", "-of", "csv=p=0", join(OUT, f)]).toString().trim().split("\n").join(" "); } catch { /* no ffprobe */ }
const views = has(/_view\d_.*\.webm$/);
check(`${N} video góc`, views.length === N, probe ? views.map(probe).join(" | ") : "");
const audio = has(/_audio_.*\.webm$/);
check("file tiếng riêng", audio.length === 1, probe && audio[0] ? probe(audio[0]) : "");
const screen = has(/_screen\.webm$/);
check("video cả màn hình (hình + tiếng)", screen.length === 1 && (!probe || /video.*audio|audio.*video/.test(probe(screen[0]))), probe && screen[0] ? probe(screen[0]) : "");
const sk = has(/_skeleton\.jsonl$/);
let skBuild, logBuild;
if (sk.length) {
  const lines = readFileSync(join(OUT, sk[0]), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const per = new Set(lines.slice(1).map((l) => l.view));
  skBuild = lines[0].build;
  check("file khung xương", lines[0].type === "header" && lines[0].raw === true && per.size === N, `${lines.length - 1} dòng, ${per.size} góc`);
} else check("file khung xương", false, "không có");
const log = has(/_log\.json$/);
if (log.length) {
  const L = JSON.parse(readFileSync(join(OUT, log[0]), "utf8"));
  logBuild = L.build;
  const f = L.recording?.files || [];
  check("nhật ký + giờ từng file", f.length >= N + 2 && f.filter((x) => x.kind !== "skeleton").every((x) => x.start_ms > 0 && x.stop_ms > x.start_ms), `${f.length} file`);
} else check("nhật ký", false, "không có");
check("ảnh chụp", has(/_snap_view\d_.*\.png$/).length === N && has(/_snap_screen\.png$/).length === 1);
const bad = logs.filter((l) => !LIB.test(l));
// Every script and stylesheet was fetched at its versioned address (tools/stamp.mjs), dynamic imports and the worker
// included, so a deploy reaches browsers at once; the menu shows the page's build id.
const ver = await ev(`(() => { const own = performance.getEntriesByType("resource").map((e) => e.name)
  .filter((n) => /\\/(js|css|vendor)\\/[^?#]*\\.(m?js|css)(\\?|$)/.test(n));
  return { build: document.querySelector('meta[name="build"]')?.content || null, n: own.length,
    bare: own.filter((n) => !/\\?v=[0-9a-f]{8}$/.test(n)), foot: document.querySelector(".foot .build")?.textContent || "" }; })()`);
// Files a vendored library loads by itself (MediaPipe's wasm loader) are outside the stamp: named here, not hidden.
const libSelf = ver.bare.filter((n) => /\/vendor\/[^/]+\/wasm\//.test(n));
const bare = ver.bare.filter((n) => !libSelf.includes(n));
check("mọi file js/css tải bằng địa chỉ có dấu phiên bản; menu hiện số bản", !!ver.build && ver.n > 20 && !bare.length && ver.foot.includes(ver.build),
  `${ver.n} file, bản ${ver.build}${bare.length ? " · thiếu dấu: " + bare.join(", ") : ""}${libSelf.length ? " · thư viện tự tải (ngoài dấu, chỉ đổi khi vendor lại): " + libSelf.map((n) => n.split("/").pop()).join(", ") : ""}`);
check("số bản ghi trong nhật ký và file khung xương", !!ver.build && logBuild === ver.build && skBuild === ver.build, `${logBuild} / ${skBuild}`);
check("console sạch", !bad.length, bad.join(" ; "));
console.log(`\nFile ở: ${OUT}`);
done(results.every(Boolean) ? 0 : 1);
