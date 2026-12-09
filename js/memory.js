// "Remember the last 90 seconds" (9/12/2026: «90 giây nhớ»; the user plays or dances first and decides AFTERWARDS to
// keep it). While it is on, every part chosen under "Photos and video" (each clean view, the sound, the whole screen)
// is ALSO recorded into this tab's memory, and the skeleton and phone-link lines are kept too; anything older than 90
// seconds is dropped as new seconds come. On a signal (the save key or a pedal, the button, the gesture: gesture.js)
// the last 90 seconds are written to the chosen folder as the same kinds of files as a recording, named
// "…_last90s_…": one video per view, the sound, the whole screen, the skeleton file, the links file, the event log.
//
// Each part is its own MediaRecorder with a key frame every second (Chrome's videoKeyFrameIntervalDuration; without
// it Chrome made a key frame only every few seconds or less, so nothing old could be dropped: measured 9/12/2026),
// and its bytes are kept by webm-ring.js. A saved file begins at the key frame at or before "90 s before the
// signal": it may hold up to about one second more, never less, unless the memory has not run 90 s yet: then it holds
// what there is, and the panel and the log say how much.
// Times: every saved file's start_ms / stop_ms are on the session clock (clock.js): the recorder's start + the frame's
// own time in the file (the file itself starts at 0). As with recordings, a recorder's start event may come a little
// after its first frame (measured for recordings: 15–60 ms for cameras and sound, ~300 ms for the whole screen).
// Nothing leaves the computer; turning it off throws the memory away.
import { webmRing } from "./webm-ring.js";
import * as folder from "./folder.js";
import * as skeletonLog from "./skeleton-log.js";
import * as linksLog from "./links-log.js";
import { FORMATS, partWords } from "./recorder.js";
import { ms } from "./clock.js";

// 90 seconds. Tests may ask for less with ?memkeep=N (2–600 s), like ?auto: the file names always say the real length.
const asked = Number(new URLSearchParams(globalThis.location?.search || "").get("memkeep"));
export const KEEP_MS = asked >= 2 && asked <= 600 ? Math.round(asked * 1000) : 90000;
const WORD = `last${Math.round(KEEP_MS / 1000)}s`; // "last90s" in every file name of a save
const KEY_EVERY_MS = 1000; // a key frame every second: what can be dropped, and how much more than 90 s a file holds
// The ring keeps 2 s more than 90: a save asks the recorders for what they hold, which brings a few frames from AFTER
// the signal; without this margin the oldest key frame could already be gone and a file would be shorter than 90 s
// (measured 9/12/2026: the whole-screen file of a 10 s test was 9.96 s; tools/memory_smoke.mjs checks "never shorter").
const MARGIN_MS = 2000;
const SLICE_MS = 500; // bytes come from the recorder twice a second

let on = false;
let since = null; // session ms when it was turned on
const parts = new Map(); // key → part
const lines = { skeleton: [], links: [] }; // the last 90 s of lines (objects, with .ms)
let saving = null;

export const isOn = () => on;

export function start() {
  if (on) return;
  on = true;
  since = ms();
}

export function stop() {
  on = false;
  since = null;
  for (const p of parts.values()) end(p);
  parts.clear();
  lines.skeleton = [];
  lines.links = [];
}

function begin(w) {
  const F = FORMATS[w.kind];
  const mime = F.mimes.find((m) => MediaRecorder.isTypeSupported(m));
  const p = { ...w, mime, ring: webmRing({ keepMs: KEEP_MS + MARGIN_MS }), start_ms: null, error: null, chain: Promise.resolve(), flushed: null, ended: false };
  try {
    p.mr = new MediaRecorder(w.stream, { mimeType: mime, ...(F.opts || {}), videoKeyFrameIntervalDuration: KEY_EVERY_MS });
  } catch (e) {
    p.error = e.name || "error";
    return p;
  }
  p.mr.ondataavailable = (e) => {
    if (e.data.size) {
      p.chain = p.chain.then(async () => { if (!p.error) p.ring.push(await e.data.arrayBuffer()); })
        .catch((err) => { p.error = err.name && err.name !== "Error" ? err.name : "webm"; });
    }
    const f = p.flushed;
    p.flushed = null;
    f?.();
  };
  p.mr.onstart = () => { p.start_ms = ms(); };
  p.mr.onerror = (e) => { p.error = e.error?.name || "error"; };
  p.mr.onstop = () => { p.ended = true; }; // its source ended (camera unplugged, sharing stopped)
  p.mr.start(SLICE_MS);
  return p;
}

function end(p) {
  try { if (p.mr && p.mr.state !== "inactive") p.mr.stop(); } catch { /* already stopped */ }
}

// wanted = [{key, kind: "view"|"audio"|"screen", view?, name?, stream, frame?}]: what is chosen for recording now.
// A part whose source changed (camera opened again, other microphone) starts again from nothing.
export function sync(wanted) {
  if (!on) return;
  const want = new Map(wanted.filter((w) => w.stream?.active).map((w) => [w.key, w]));
  for (const [k, p] of parts) {
    const w = want.get(k);
    if (!w || w.stream !== p.stream || p.ended) { end(p); parts.delete(k); }
  }
  for (const [k, w] of want) if (!parts.has(k)) parts.set(k, begin(w));
}

// One skeleton / phone-link line (the same objects the recording files get).
export function line(kind, obj) {
  if (!on) return;
  const L = lines[kind];
  L.push(obj);
  const edge = obj.ms - KEEP_MS - 5000;
  if (L[0].ms < edge - 2000) { // drop in batches, not on every line
    let k = 0;
    while (k < L.length && L[k].ms < edge) k++;
    L.splice(0, k);
  }
}

// For the panel, once a second: {parts: [{kind, view, have_ms, error}], have_ms (the shortest part's), bytes, since}.
export function info() {
  if (!on) return null;
  const list = [...parts.values()].map((p) => {
    const s = p.ring.span();
    return { kind: p.kind, view: p.view, have_ms: s.from === null ? 0 : s.to - s.from, bytes: s.bytes, error: p.error };
  });
  return { parts: list, have_ms: list.length ? Math.min(...list.map((x) => x.have_ms)) : 0, bytes: list.reduce((n, x) => n + x.bytes, 0), since };
}

// Ask the recorder for what it holds right now, and wait until it is in the ring.
function flush(p) {
  if (!p.mr || p.mr.state !== "recording") return p.chain;
  return new Promise((res) => {
    const t = setTimeout(res, 1500);
    p.flushed = () => { clearTimeout(t); res(); };
    p.mr.requestData();
  }).then(() => p.chain);
}

// Write the last 90 seconds before `at` (session ms of the signal). via = "key" | "button" | "gesture";
// gesture_from_ms = when the gesture began to be held. logText(clip) gives the event log's text.
// → the clip description (also in the log): {stamp, via, signal_ms, files: [...], seconds, log}; null if a save is
// already running. A folder error is thrown (the caller says it in words).
export async function save({ at, via, gesture_from_ms = null, logText }) {
  if (!on) throw new DOMException("memory is off", "MemoryOff");
  if (saving) return null;
  saving = (async () => {
    const list = [...parts.values()];
    await Promise.all(list.map(flush));
    const st = folder.stamp();
    const from = at - KEEP_MS;
    const files = [];
    for (const p of list) {
      const desc = { kind: p.kind, ...(p.view ? { view: p.view } : {}), ...(p.name ? { source: p.name } : {}), mime: p.mime, ...(p.frame ? { frame: p.frame } : {}) };
      const c = p.start_ms === null || p.error ? null : p.ring.cut(from - p.start_ms);
      if (!c) { files.push({ file: null, ...desc, error: p.error || "nothing_kept_yet" }); continue; }
      const file = folder.fileName(st, [WORD, ...partWords(p)], "webm");
      const blob = new Blob(c.parts, { type: p.mime });
      await folder.save(file, blob);
      files.push({ file, ...desc, start_ms: p.start_ms + c.from, stop_ms: p.start_ms + c.to, recorder_start_ms: p.start_ms, bytes: blob.size });
    }
    const got = files.filter((f) => f.start_ms !== undefined);
    const first = got.length ? Math.min(...got.map((f) => f.start_ms)) : from;
    for (const [kind, header] of [["skeleton", skeletonLog.header], ["links", linksLog.header]]) {
      const L = lines[kind].filter((x) => x.ms >= first && x.ms <= at);
      if (!L.length) continue;
      const file = folder.fileName(st, [WORD, kind], "jsonl");
      const head = { ...header(st), last_seconds: { kept_ms: KEEP_MS, signal_ms: at, via } };
      await folder.save(file, new Blob([[head, ...L].map((x) => JSON.stringify(x)).join("\n") + "\n"], { type: "application/x-ndjson" }));
      files.push({ file, kind, lines: L.length, first_ms: L[0].ms, last_ms: L[L.length - 1].ms });
    }
    const seconds = got.length ? Math.round((Math.max(...got.map((f) => f.stop_ms)) - first) / 100) / 10 : 0;
    const clip = {
      stamp: st, via, signal_ms: at, ...(gesture_from_ms !== null ? { gesture_from_ms } : {}), asked_ms: KEEP_MS,
      memory_since_ms: since, seconds,
      note: {
        vi: "90 giây trước tín hiệu (signal_ms). Mỗi file bắt đầu ở khung chính gần nhất trước mốc đó, nên có thể dài hơn 90 giây tới khoảng 1 giây; ngắn hơn nếu bộ nhớ chưa chạy đủ 90 giây (memory_since_ms) hoặc nguồn mới mở lại. start_ms / stop_ms = khung đầu và khung cuối của file, cùng đồng hồ với nhật ký. Cử chỉ: gesture_from_ms = lúc bắt đầu giữ (phần từ đó tới signal_ms là lúc đang làm cử chỉ).",
        en: "The 90 seconds before the signal (signal_ms). Each file begins at the key frame at or before that point, so it may be up to about 1 second longer; shorter if the memory had not run 90 seconds yet (memory_since_ms) or its source was opened again. start_ms / stop_ms = the file's first and last frame, on the log's clock. Gesture: gesture_from_ms = when holding began (from there to signal_ms the gesture is being made).",
      },
      files,
    };
    const log = folder.fileName(st, [WORD, "log"], "json");
    await folder.save(log, logText(clip));
    return { ...clip, log };
  })();
  try {
    return await saving;
  } finally {
    saving = null;
  }
}
