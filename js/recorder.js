// Records every visible camera at the same moment, straight into a folder the user picks (Chrome's
// File System Access API), one .webm per view plus the event log. Chunks go to disk every second, so a
// long session does not fill memory. All recorders start in the same tick, on the same clock as the log.
import { APP } from "./brand.js";

let dir = null;
let recs = [];

const safe = (s) => String(s).replace(/[^\w.-]+/g, "_").slice(0, 40);

export const canRecord = () => typeof window.showDirectoryPicker === "function" && typeof MediaRecorder === "function";

// Must be called straight from a click (the folder picker needs a user gesture).
export async function start(views) {
  dir = dir || (await window.showDirectoryPicker({ id: APP.slug, mode: "readwrite" }));
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
  recs = [];
  for (const v of views) { // v = {view, name, stream}
    const fh = await dir.getFileHandle(`${APP.slug}_${stamp}_view${v.view}_${safe(v.name)}.webm`, { create: true });
    const w = await fh.createWritable();
    const mr = new MediaRecorder(v.stream, { mimeType: mime });
    const r = { mr, w, chain: Promise.resolve() };
    mr.ondataavailable = (e) => { if (e.data.size) r.chain = r.chain.then(() => w.write(e.data)); };
    recs.push(r);
  }
  recs.forEach((r) => r.mr.start(1000));
  return { stamp, n: recs.length };
}

export async function stop(stamp, logText) {
  await Promise.all(recs.map((r) => new Promise((res) => { r.mr.onstop = res; r.mr.stop(); })));
  for (const r of recs) {
    await r.chain;
    await r.w.close();
  }
  const fh = await dir.getFileHandle(`${APP.slug}_${stamp}_log.json`, { create: true });
  const w = await fh.createWritable();
  await w.write(logText);
  await w.close();
  const n = recs.length + 1;
  recs = [];
  return n;
}
