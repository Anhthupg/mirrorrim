#!/usr/bin/env node
// Test of "phones as cameras" in headless Chrome, with FAKE cameras only (never the real ones): one window is the
// computer (the app), up to four more windows are phones (phone.html). Each phone is connected the way a person
// does it, except that the phone's code is pasted instead of shown to a camera:
//   the app's QR code is READ BACK with Chrome's BarcodeDetector (so the drawn code is checked, not just the text) →
//   the phone page opens with it → "Turn the camera on" → the phone's QR code is read back too and must equal its
//   code → phone 1: SHOWN to the app's camera (the camera the app reads with is replaced, in this test only, by a
//   picture of that QR code, so the app's own camera reading is tried); the other phones: pasted → the view goes live.
// Then: detection on all views, a ~6 s recording (one clean video per view + the links file + the log), a phone that
// disconnects itself (its view is freed, the log says why), a view the computer stops (the phone says so), and clean
// consoles everywhere. Prints ĐẠT / TRƯỢT; exit code 1 if any fails.
//   node tools/phones_smoke.mjs [phones 1–4, default 4] [url, default http://127.0.0.1:8770/]
//   SHOTS=<folder> node tools/phones_smoke.mjs …   also saves screenshots (phone screens at phone size, the app)
// Needs Node 22+ and Google Chrome. Same machine for both ends, so it says nothing about a real Wi-Fi: that needs real
// phones (see README, "Điện thoại làm camera").
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const N = Math.min(4, Math.max(1, Number(process.argv[2] || 4)));
const BASE = new URL(process.argv[3] || "http://127.0.0.1:8770/");
const PORT = 9343;
const CHROME = process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome";
const LIB = /gl_context|Graph successfully|landmark_projection|OpenGL error checking/; // MediaPipe's own info lines
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${detail ? " · " + detail : ""}`); };

try { await fetch(`http://127.0.0.1:${PORT}/json/version`); console.error(`Cổng ${PORT} đang bận: còn một Chrome test cũ, tắt nó trước.`); process.exit(1); } catch { /* free */ }
const prof = mkdtempSync(join(tmpdir(), "mirrorrim-phones-"));
const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`,
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required",
  "--enable-unsafe-webgpu", "--no-first-run", "--no-default-browser-check", "--window-size=1600,1000", "about:blank"], { stdio: "ignore" });
const exited = new Promise((r) => proc.on("exit", r));
const done = async (code) => {
  try { proc.kill(); } catch { /* gone */ }
  await Promise.race([exited, sleep(5000)]);
  try { rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* left in temp */ }
  process.exit(code);
};
process.on("uncaughtException", (e) => { console.error(e); done(1); });
process.on("unhandledRejection", (e) => { console.error(e); done(1); });

// one browser connection, one session per window (flat sessions)
let ver = null;
for (let k = 0; k < 50 && !ver; k++) { await sleep(200); try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch { /* starting */ } }
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const waits = new Map();
const logs = new Map(); // sessionId → lines
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); return; }
  const L = logs.get(m.sessionId);
  if (!L) return;
  if (m.method === "Runtime.consoleAPICalled") L.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  if (m.method === "Runtime.exceptionThrown") L.push(`[exception] ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
  if (m.method === "Log.entryAdded") L.push(`[${m.params.entry.level}] ${m.params.entry.text} ${m.params.entry.url || ""}`);
});
const raw = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id;
  waits.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
});
async function windowAt(url, before = "") {
  const { targetId } = await raw("Target.createTarget", { url: "about:blank", newWindow: true });
  const { sessionId } = await raw("Target.attachToTarget", { targetId, flatten: true });
  logs.set(sessionId, []);
  const send = (m, p) => raw(m, p, sessionId);
  for (const d of ["Runtime", "Log", "Page"]) await send(`${d}.enable`);
  if (before) await send("Page.addScriptToEvaluateOnNewDocument", { source: before });
  await send("Page.navigate", { url });
  const ev = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  return { sessionId, send, ev, logs: logs.get(sessionId) };
}
const SHOTS = process.env.SHOTS || "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const shot = async (w, name) => {
  if (!SHOTS) return;
  const { data } = await w.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(data, "base64"));
};
const until = async (w, expr, ms = 15000) => { for (let k = 0; k < ms / 250; k++) { const v = await w.ev(expr).catch(() => null); if (v) return v; await sleep(250); } return null; };
const READ_QR = (sel) => `(async () => { const c = document.querySelector(${JSON.stringify(sel)}); if (!c || !c.offsetParent) return null;
  const r = await new BarcodeDetector({ formats: ["qr_code"] }).detect(await createImageBitmap(c)); return r[0]?.rawValue || null; })()`;

// ---- the computer ----
// Every camera the app opens by its id (a view, or the extra camera that reads codes) shows a picture this test draws
// (window.__scan): a phone's QR code is "held up" to the computer by drawing it there. Only in this test.
const app = await windowAt(new URL("?reset=1&pose=1&hands=1", BASE).href, `window.showDirectoryPicker = async () =>
  (await navigator.storage.getDirectory()).getDirectoryHandle("phones", { create: true });
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = (c) => {
    if (!c?.video?.deviceId) return gum(c);
    if (!window.__scan) { window.__scan = document.createElement("canvas"); window.__scan.width = 640; window.__scan.height = 480;
      const g = window.__scan.getContext("2d"); g.fillStyle = "#777"; g.fillRect(0, 0, 640, 480); }
    return Promise.resolve(window.__scan.captureStream(10));
  };`);
await sleep(3000);
await app.ev(`document.querySelector("button.primary")?.click()`); // allow cameras (fake): the camera lists get names
await sleep(1500);
const LIB_URL = JSON.stringify(new URL("vendor/qrcode-generator/qrcode.mjs", BASE).href);
const holdUp = (code) => app.ev(`(async () => { const { qrcode } = await import(${LIB_URL}); const q = qrcode(0, "M");
  q.addData(${JSON.stringify(code)}, "Byte"); q.make(); const n = q.getModuleCount(), cell = Math.floor(400 / (n + 8)), g = window.__scan.getContext("2d");
  const tick = () => { g.fillStyle = "#777"; g.fillRect(0, 0, 640, 480); g.fillStyle = "#fff"; g.fillRect(120, 40, (n + 8) * cell, (n + 8) * cell); g.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(120 + (k + 4) * cell, 40 + (r + 4) * cell, cell, cell); };
  clearInterval(window.__scanTimer); tick(); window.__scanTimer = setInterval(tick, 100); })()`);
const putDown = () => app.ev(`(() => { clearInterval(window.__scanTimer); const g = window.__scan?.getContext("2d"); if (g) { g.fillStyle = "#777"; g.fillRect(0, 0, 640, 480); } })()`);
const setView = (i, value) => app.ev(`(() => { const s = document.querySelectorAll(".slot > select")[${i}]; s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change")); })()`);

// How each phone's code reaches the computer (the person's real choices):
//   1: held up to a camera that is SHOWING in a view (view 4 shows the computer's camera; no extra camera chosen)
//   2: held up to the extra camera (no view shows a camera of this computer, so the app reads the first camera)
//   3: read only after 100 s (the person is slow): the phone must still be waiting with the same code, and connect
//   4: pasted
const HOW = ["view", "extra", "late", "paste"];
const phones = [];
// With 4 phones, phone 4 plays a page kept from an older deploy: its build id is changed as the page is parsed. The
// computer must say so plainly (and write that phone's own build in the log).
const appBuild = await app.ev(`document.querySelector('meta[name="build"]')?.content || null`);
const OLD = "0ld0ld00";
const fakeOld = N === 4 ? 3 : -1;
const OLD_PAGE = `new MutationObserver((ms, o) => { const m = document.querySelector('meta[name="build"]');
  if (m) { m.content = "${OLD}"; o.disconnect(); } }).observe(document, { childList: true, subtree: true });`;
const OTHER_SAID = `(() => { const x = [...document.querySelectorAll(".side *")].find((e) => e.children.length === 0 && /bản app khác|another build/.test(e.textContent)); return x ? x.textContent : null; })()`;
if (N >= 1) {
  await setView(3, await app.ev(`document.querySelectorAll(".slot > select")[3].options[1].value`)); // the computer's camera in view 4
  await until(app, `/×/.test(document.querySelectorAll(".slot .st")[3]?.textContent || "")`, 8000);
}
for (let i = 0; i < N; i++) {
  const how = HOW[i];
  await setView(i, "pick:phone");
  const url = await until(app, READ_QR(".pair .qr"), 10000);
  check(`góc ${i + 1}: mã QR của máy tính đọc lại được`, !!url && /phone\.html#M1~o~/.test(url), url ? `${url.length} ký tự` : "không đọc được");
  if (!url) break;
  const extra = await app.ev(`document.querySelector(".pair select")?.value || ""`);
  if (how === "view") check("có camera của máy này trên màn hình → không mở thêm camera nào để đọc", extra === "", extra);
  if (how === "extra") check("không góc nào là camera của máy này → đọc thêm bằng camera đầu tiên", extra !== "", extra.slice(0, 12));
  if (i === 0) await shot(app, "app-pairing");
  const phone = await windowAt(new URL(`phone.html#${url.split("#")[1]}`, BASE).href, i === fakeOld ? OLD_PAGE : "");
  await phone.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); // an iPhone-sized screen
  await sleep(1200);
  if (i === 0) await shot(phone, "phone-1-start");
  const hashGone = await phone.ev(`location.hash === ""`);
  await phone.ev(`[...document.querySelectorAll("button.primary")].find((b) => b.offsetParent)?.click()`); // "Turn the camera on"
  let code = await until(phone, `document.querySelector(".code")?.value || null`, 10000);
  const qr = code ? await until(phone, READ_QR(".qrbox .qr"), 5000) : null;
  if (i === 0) await shot(phone, "phone-2-code");
  check(`điện thoại ${i + 1}: mã trả lời hiện ra, mã QR đọc lại đúng, địa chỉ đã xoá mã`, !!code && qr === code && hashGone, code ? `${code.length} ký tự` : "");
  if (how === "late") { // nobody reads it for 100 s (on a real iPhone the phone used to give up and say "lost")
    await sleep(100000);
    const after = await phone.ev(`JSON.stringify({ code: document.querySelector(".code")?.value, msg: document.querySelector(".msg")?.textContent || "" })`);
    const a = JSON.parse(after);
    check("100 giây chưa ai đọc mã → điện thoại vẫn chờ, cùng mã, không báo mất kết nối", a.code === code && !/lost|mất kết nối/.test(a.msg), a.msg);
  }
  if (how === "view" || how === "extra") await holdUp(code || "");
  else await app.ev(`(() => { const p = document.querySelector(".pair .paste"); p.value = ${JSON.stringify(code || "")};
      p.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })); })()`);
  const live = await until(app, `(() => { const st = document.querySelectorAll(".slot .st")[${i}]; return st && /Mb\\/s/.test(st.textContent) ? st.textContent : null; })()`, 20000);
  await putDown();
  const wordsHow = { view: "mã đưa trước camera đang hiện ở một góc", extra: "mã đưa trước camera ngoài màn hình", late: "mã đọc sau 100 giây, dán", paste: "mã dán" }[how];
  check(`góc ${i + 1}: hình điện thoại tới (${wordsHow})`, !!live, live || `không tới · ${await app.ev(`JSON.stringify({ pair: document.querySelector(".pair")?.hidden ? "ẩn" : document.querySelector(".pair .pairst")?.textContent, sel: [...document.querySelectorAll(".slot > select")].map((x) => x.value), st: [...document.querySelectorAll(".slot .st")].map((x) => x.textContent) })`)}`);
  if (i === 0) check("điện thoại cùng bản với máy tính → không cảnh báo", !(await app.ev(OTHER_SAID)));
  if (i === fakeOld) {
    const said = await until(app, OTHER_SAID, 5000);
    check("điện thoại chạy bản cũ → máy tính báo, nêu cả hai số bản", !!said && said.includes(OLD) && said.includes(appBuild), said || "không báo");
  }
  const phLive = await until(phone, `(() => { const x = document.querySelector(".live"); return x && x.textContent ? x.textContent : null; })()`, 8000);
  check(`điện thoại ${i + 1}: báo đang gửi (số thật của trình duyệt)`, !!phLive, phLive || "");
  if (i === 0) await shot(phone, "phone-3-live");
  if (how === "view" && N >= 2) await setView(3, ""); // the computer's camera leaves view 4: from now on no view shows one
  phones.push(phone);
}

await app.send("Page.bringToFront");
await sleep(5000);
const names = await app.ev(`[...document.querySelectorAll(".slot > select")].map((s) => s.selectedOptions[0]?.textContent || "")`);
check(`${phones.length} góc là điện thoại`, names.filter((n) => n.startsWith("☏")).length === phones.length, names.join(" | "));
const pose = await until(app, `(() => { const x = [...document.querySelectorAll(".side *")].find((e) => e.children.length === 0 && /chia cho \\d góc|shared by \\d views/.test(e.textContent)); return x ? x.textContent : null; })()`, 20000);
check("nhận diện chạy trên các góc điện thoại", !!pose, pose || "");
await shot(app, "app-4-phones");

// ---- record ~6 s ----
await app.ev(`document.querySelector("button.rec").click()`);
await sleep(6500);
check("đang ghi", await app.ev(`document.querySelector("button.rec").classList.contains("on")`));
await app.ev(`document.querySelector("button.rec").click()`);
await sleep(3500);
const files = await app.ev(`(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("phones"); const out = [];
  for await (const [n, h] of d.entries()) { const f = await h.getFile(); out.push({ n, size: f.size, text: n.endsWith(".jsonl") || n.endsWith(".json") ? await f.text() : null }); } return out; })()`);
const vids = files.filter((f) => /_view\d_.*\.webm$/.test(f.n) && f.size > 20000);
check(`${phones.length} video góc từ điện thoại`, vids.length === phones.length, vids.map((f) => `${f.n.replace(/^.*_(view\d_[^.]*).*$/, "$1")} ${Math.round(f.size / 1024)} KB`).join(" | "));
const lk = files.find((f) => f.n.endsWith("_links.jsonl"));
const lkLines = lk ? lk.text.trim().split("\n").map((l) => JSON.parse(l)) : [];
const perPhone = new Set(lkLines.slice(1).map((l) => l.phone));
check("file đường truyền: phần đầu + dòng của từng điện thoại", lkLines[0]?.type === "header" && perPhone.size === phones.length,
  `${lkLines.length - 1} dòng · ví dụ ${JSON.stringify(lkLines[lkLines.length - 1] || {})}`);
const log = files.find((f) => f.n.endsWith("_log.json"));
const L = log ? JSON.parse(log.text) : null;
const phoneSources = (L?.sources || []).filter((x) => x.kind === "phone");
check("nhật ký: điện thoại là nguồn, có tên camera của nó", phoneSources.length === phones.length && phoneSources.every((x) => "label" in x),
  phoneSources.map((x) => `${x.name} (${x.label || "?"})`).join(", "));
// each phone shows which build its page runs and the log writes each phone's own build and browser
const phBuild = await phones[0].ev(`document.querySelector(".build")?.textContent || ""`);
check("điện thoại hiện số bản; nhật ký ghi số bản + trình duyệt của từng điện thoại", !!appBuild && phBuild.includes(appBuild)
  && phoneSources.every((x, k) => x.build === (k === fakeOld ? OLD : appBuild) && /Mozilla/.test(x.browser || "")),
  `máy tính ${appBuild} · ${phoneSources.map((x) => x.build).join(", ")}${phoneSources.filter((x, k) => x.build !== (k === fakeOld ? OLD : appBuild)).map((x) => " · sai: " + JSON.stringify(x)).join("")}`);
const lateHello = (L?.entries || []).filter((e) => e.type === "sourceInfo" && e.info && "build" in e.info).length;
if (lateHello) console.log(`      (ghi chú: ${lateHello} điện thoại báo "hello" SAU khi hình tới; vẫn ghi đủ nhờ sourceInfo)`);
const drops = (L?.entries || []).filter((e) => e.type === "dropSource").map((e) => `${e.reason || "?"} @${e.ms} ms`);
check("không điện thoại nào tự rớt trong lúc chạy", drops.length === 0, drops.join(", "));
check("nhật ký: mỗi file có start_ms / stop_ms", !!L?.recording?.files?.length && L.recording.files.filter((f) => f.kind === "view").every((f) => f.start_ms != null && f.stop_ms != null));

// ---- a phone disconnects itself; the computer stops another view ----
if (phones.length >= 2) {
  await phones[1].ev(`[...document.querySelectorAll("button")].find((b) => /Ngắt|Disconnect/.test(b.textContent))?.click()`);
  const freed = await until(app, `document.querySelectorAll(".slot > select")[1].value === ""`, 8000);
  const why = await app.ev(`(() => { const x = [...document.querySelectorAll(".side *")].find((e) => e.children.length === 0 && /ngắt từ điện thoại|disconnected on the phone/.test(e.textContent)); return x ? x.textContent : null; })()`);
  check("điện thoại tự ngắt → góc được giải phóng, có báo", !!freed && !!why, why || "");
  const phStopped = await phones[1].ev(`document.querySelector(".msg")?.textContent || ""`);
  check("điện thoại báo đã ngắt", /Đã ngắt|Disconnected/.test(phStopped), phStopped);
}
if (phones.length >= 3) {
  await app.ev(`(() => { const s = document.querySelectorAll(".slot > select")[2]; s.value = ""; s.dispatchEvent(new Event("change")); })()`);
  const said = await until(phones[2], `(() => { const t = document.querySelector(".msg")?.textContent || ""; return /Đã ngắt|Disconnected/.test(t) ? t : null; })()`, 8000);
  check("máy tính bỏ góc → điện thoại báo đã ngắt", !!said, said || "");
}
// the error box shows only the app's own errors, not those of scripts a browser puts into the page (Brave on iPhone)
if (phones.length) {
  const box = await phones[0].ev(`(() => {
    const base = location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, ""), lines = () => document.querySelectorAll("#boot-error .lines div").length;
    const fire = (message, filename) => window.dispatchEvent(new ErrorEvent("error", { message, filename, lineno: 1 }));
    fire("ReferenceError: Can't find variable: __firefox__", location.href); fire("Script error.", "");
    const foreign = lines();
    fire("TypeError: test error in the app", base + "js/phone.js");
    const own = lines() - foreign;
    document.getElementById("boot-error").hidden = true; document.querySelector("#boot-error .lines").replaceChildren();
    return { foreign, own }; })()`);
  check("hộp lỗi: bỏ lỗi của script trình duyệt chèn vào, vẫn báo lỗi của app", box.foreign === 0 && box.own === 1, JSON.stringify(box));
}
// a shared screen still works after sources became a registry (if this headless Chrome can share at all)
const share = await app.send("Runtime.evaluate", { userGesture: true, awaitPromise: true, returnByValue: true,
  expression: `(async () => { const b = document.querySelectorAll(".slot button.share")[1]; b.click(); await new Promise((r) => setTimeout(r, 2500));
    return document.querySelectorAll(".slot > select")[1].selectedOptions[0]?.textContent || ""; })()` });
const shared = share.result?.value || "";
if (shared.startsWith("⧉")) {
  await app.ev(`document.querySelectorAll(".slot button.share")[1].click()`); // stop sharing
  await sleep(800);
  check("chia sẻ màn hình vẫn chạy (registry nguồn)", shared.startsWith("⧉") && (await app.ev(`document.querySelectorAll(".slot > select")[1].value === ""`)), shared);
} else {
  console.log(`BỎ QUA chia sẻ màn hình: Chrome headless này không chia sẻ được (${shared || "không có nguồn"})`);
}
await sleep(1500);
for (const [k, w] of [["máy tính", app], ...phones.map((p, i) => [`điện thoại ${i + 1}`, p])]) {
  const bad = w.logs.filter((l) => !LIB.test(l) && /^\[(error|warning|exception)\]/.test(l));
  check(`console sạch: ${k}`, bad.length === 0, bad.slice(0, 3).join(" | "));
}
await done(results.every(Boolean) ? 0 : 1);
