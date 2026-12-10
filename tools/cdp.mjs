// Shared plumbing of the browser tests: a headless Chrome with FAKE cameras and a FAKE microphone (never the real
// ones), driven over the DevTools protocol. The folder picker cannot be clicked headless, so it is replaced by a
// folder in the origin-private file system (only in tests), and files() copies what the app saved out of it.
// Used by tools/memory_smoke.mjs. Deferred SSOT (9/12/2026): tools/smoke.mjs and tools/phones_smoke.mjs still carry
// their own copy of this plumbing; move them onto this file when they are next changed.
// Lessons kept here (6/12/2026): a test Chrome left running on the same port makes the next run talk to the OLD one, so
// the port is checked first; with several fake cameras Chrome ignores --use-file-for-fake-video-capture.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome";
export const LIB = /gl_context|Graph successfully|landmark_projection|OpenGL error checking/; // MediaPipe's own info lines
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One ĐẠT / TRƯỢT line per check.
export function checker() {
  const results = [];
  const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${detail ? " · " + detail : ""}`); };
  return { check, results, failed: () => results.filter((x) => !x).length };
}

// → {ev, send, logs, done, files, prof}. cameras = number of fake cameras; folder = the fake folder's name.
export async function launch({ port, cameras = 2, folder = "smoke", size = "1600,1000" }) {
  try { await fetch(`http://127.0.0.1:${port}/json/version`); console.error(`Cổng ${port} đang bận: còn một Chrome test cũ, tắt nó trước.`); process.exit(1); } catch { /* free */ }
  const prof = mkdtempSync(join(tmpdir(), "mirrorrim-chrome-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
    `--use-fake-device-for-media-stream=device-count=${cameras}`, "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required",
    "--enable-unsafe-webgpu", "--no-first-run", "--no-default-browser-check", `--window-size=${size}`, "about:blank"], { stdio: "ignore" });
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
  for (let k = 0; k < 50 && !list; k++) { await sleep(200); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { /* starting */ } }
  const ws = new WebSocket(list.find((x) => x.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const waits = new Map();
  const logs = [];
  ws.addEventListener("message", (m0) => {
    const m = JSON.parse(m0.data);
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
  const ev = async (expression, { gesture = false } = {}) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: gesture });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  for (const d of ["Runtime", "Log", "Page"]) await send(`${d}.enable`);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.showDirectoryPicker = async () =>
    (await navigator.storage.getDirectory()).getDirectoryHandle(${JSON.stringify(folder)}, { create: true });` });

  // Copy every file the app saved in the fake folder to `out`; → their names.
  async function files(out) {
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const names = await ev(`(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(${JSON.stringify(folder)}); const o = []; for await (const [n] of d.entries()) o.push(n); return o; })()`);
    for (const n of names) {
      const b64 = await ev(`(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(${JSON.stringify(folder)});
        const buf = new Uint8Array(await (await (await d.getFileHandle(${JSON.stringify(n)})).getFile()).arrayBuffer());
        let s = ""; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); return btoa(s); })()`);
      writeFileSync(join(out, n), Buffer.from(b64, "base64"));
    }
    return names;
  }
  return { ev, send, logs, done, files, prof }; // prof: the test Chrome's profile folder (its processes carry it)
}
