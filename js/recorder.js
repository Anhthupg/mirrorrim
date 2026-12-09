// Records one session into the chosen folder (folder.js). Every part starts in the same tick, and every start and
// stop is written down on the session clock (clock.js), so the files line up with each other and with the log:
//  · one .webm per chosen view, straight from the camera: CLEAN (no skeleton, no display adjustment, not mirrored)
//  · the microphone as its own sound file (.webm, Opus), if a microphone is chosen and working
//  · the whole screen as seen (composite.js: the grid, mirrored as shown, skeleton if on), with the sound, if chosen
//  · the raw skeleton file (skeleton-log.js), opened at the first detection while recording
//  · the links file (links-log.js): how each phone's picture arrived, once a second, if a phone is connected
//  · at stop: the event log (_log.json) with the list of files and their start_ms / stop_ms
// Timing, measured 6/12/2026 (headless Chrome 158): a camera or sound file's own length matched stop_ms − start_ms
// within ~15–60 ms; the whole-screen file's "start" event came ~300 ms after its first frame, so start_call_ms (the
// tick every part was started in) is written too. For frame-exact sync between files, clap once at the start.
// Chunks go to disk every second, so a long session does not fill memory (Chrome keeps each file as
// "<name>.crswap" until stop, then gives it its real name).
import * as folder from "./folder.js";
import * as skeletonLog from "./skeleton-log.js";
import * as linksLog from "./links-log.js";
import { ms } from "./clock.js";

// Formats, best first: the first one this Chrome supports is used (the log says which). Shared with the "last 90
// seconds" memory (memory.js), so both save the same kinds of files.
export const FORMATS = {
  view: { mimes: ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"] },
  audio: { mimes: ["audio/webm;codecs=opus", "audio/webm"], opts: { audioBitsPerSecond: 192000 } },
  screen: { mimes: ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"] },
};

// A part's words in its file name: view → "view2_<camera>", sound → "audio_<microphone>", whole screen → "screen".
// Shared with memory.js.
export const partWords = (p) => (p.kind === "view" ? [`view${p.view}`, p.name] : p.kind === "audio" ? ["audio", p.name] : ["screen"]);

let session = null; // {stamp, parts: [...], skeleton: writer|null, links: writer|null}

export const canRecord = () => folder.canSave() && typeof MediaRecorder === "function";
export const active = () => !!session;

const describe = (p) => ({
  file: p.file, kind: p.kind, ...(p.view ? { view: p.view } : {}), ...(p.name ? { source: p.name } : {}),
  mime: p.mime, start_ms: p.start_ms, stop_ms: p.stop_ms, ...(p.frame ? { frame: p.frame } : {}), ...(p.error ? { error: p.error } : {}),
});

// sources = {views: [{view, name, stream}], audio: {name, stream} | null, screen: {stream, width, height} | null}
// Must be called straight from a click or key (the folder picker needs one the first time).
export async function start({ views, audio, screen }) {
  await folder.folder();
  const stamp = folder.stamp();
  const plan = [
    ...views.map((v) => ({ kind: "view", view: v.view, name: v.name, stream: v.stream })),
    ...(audio ? [{ kind: "audio", name: audio.name, stream: audio.stream }] : []),
    ...(screen ? [{ kind: "screen", stream: screen.stream, frame: `${screen.width}x${screen.height}` }] : []),
  ].map((p) => ({ ...p, file: folder.fileName(stamp, partWords(p), "webm") }));
  const parts = [];
  try {
    for (const p of plan) {
      const F = FORMATS[p.kind];
      const mime = F.mimes.find((m) => MediaRecorder.isTypeSupported(m));
      const w = await folder.open(p.file);
      const part = { ...p, mime, w, chain: Promise.resolve(), start_ms: null, stop_ms: null };
      part.mr = new MediaRecorder(p.stream, { mimeType: mime, ...(F.opts || {}) });
      part.mr.ondataavailable = (e) => { if (e.data.size) part.chain = part.chain.then(() => w.write(e.data)); };
      part.mr.onstart = () => { part.start_ms = ms(); };
      part.mr.onerror = (e) => { part.error = e.error?.name || "error"; };
      part.stopped = new Promise((res) => { part.mr.onstop = () => { part.stop_ms ??= ms(); res(); }; });
      parts.push(part);
    }
  } catch (e) {
    await Promise.all(parts.map((p) => p.w.abort().catch(() => {})));
    throw e;
  }
  session = { stamp, parts, skeleton: null, links: null, start_call_ms: ms() };
  parts.forEach((p) => p.mr.start(1000)); // same tick
  return { stamp, files: parts.map(describe) };
}

// One skeleton line while recording; the skeleton file is opened at the first one.
export function skeleton(line) {
  if (!session) return;
  session.skeleton ||= Object.assign(skeletonLog.writer(folder.fileName(session.stamp, ["skeleton"], "jsonl"), skeletonLog.header(session.stamp)), { start_ms: line.ms });
  session.skeleton.add(line);
  session.skeleton.stop_ms = line.ms;
}

// One phone-link line while recording; the links file is opened at the first one.
export function links(line) {
  if (!session) return;
  session.links ||= Object.assign(skeletonLog.writer(folder.fileName(session.stamp, ["links"], "jsonl"), linksLog.header(session.stamp)), { start_ms: line.ms });
  session.links.add(line);
  session.links.stop_ms = line.ms;
}

// Stops every part, closes the files, then writes the event log: logText({stamp, start_call_ms, stop_call_ms, files})
// gives its text.
export async function stop(logText) {
  const s = session;
  if (!s) return 0;
  session = null;
  const stop_call_ms = ms();
  s.parts.forEach((p) => { if (p.mr.state !== "inactive") p.mr.stop(); }); // a part whose source ended has stopped already
  await Promise.all(s.parts.map((p) => p.stopped));
  for (const p of s.parts) {
    await p.chain.catch((e) => { p.error ||= e.name || "write"; });
    await p.w.close().catch((e) => { p.error ||= e.name || "close"; });
  }
  const files = s.parts.map(describe);
  for (const [kind, w] of [["skeleton", s.skeleton], ["links", s.links]]) {
    if (!w) continue;
    const r = await w.close();
    files.push({ file: w.name, kind, lines: r.lines, first_ms: w.start_ms, last_ms: w.stop_ms, ...(r.error ? { error: r.error } : {}) });
  }
  const logName = folder.fileName(s.stamp, ["log"], "json");
  await folder.save(logName, logText({ stamp: s.stamp, start_call_ms: s.start_call_ms, stop_call_ms, files }));
  return files.length + 1;
}
