#!/usr/bin/env node
// Every skeleton model of the app (js/detectors.js) on ONE still picture, and what the countdown gesture (js/gesture.js)
// makes of each model's points: where a model puts the elbows and wrists, how sure it is, and at which step the X
// stops. For a real try someone sends as a photo or screenshot (crop it to the one view first, and flip it back if
// the view was shown mirrored: the models see the camera's own picture).
//
//   node tools/pose_still.mjs <picture.png|jpg> [confidence threshold, default 0.5] [folder for drawn copies]
//
// With a folder, each model's points are drawn on a copy of the picture (<folder>/<model>.png): shoulders, elbows and
// wrists, the forearms as lines, each point with its confidence. Needs the app served on 127.0.0.1:8770
// (python3 serve.py 8770); runs in a headless Chrome with fake cameras, never the real ones.
// Written 9/12/2026 for a real try whose X was not seen («chéo mà không ra chéo ha»).
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { launch, sleep } from "./cdp.mjs";

const [pic, c0, outDir] = process.argv.slice(2);
if (!pic) { console.error("Dùng: node tools/pose_still.mjs <ảnh> [ngưỡng, mặc định 0.5] [thư mục để vẽ]"); process.exit(2); }
const minConf = Number(c0 || 0.5);
const mime = extname(pic).toLowerCase() === ".png" ? "image/png" : "image/jpeg";
const dataUrl = `data:${mime};base64,${readFileSync(pic).toString("base64")}`;

const { ev, done } = await launch({ port: 9338, cameras: 1, folder: "still" });
await ev(`location.href = "http://127.0.0.1:8770/index.html"`);
await sleep(2500);
const res = await ev(`(async () => {
  const img = new Image();
  img.src = ${JSON.stringify(dataUrl)};
  await img.decode();
  const c = document.createElement("canvas"); // the picture, posing as a video for the models
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext("2d").drawImage(img, 0, 0);
  Object.defineProperty(c, "videoWidth", { value: c.width });
  Object.defineProperty(c, "videoHeight", { value: c.height });
  const { DETECTORS } = await import("./js/detectors.js");
  const { GESTURES, best } = await import("./js/gesture.js");
  const { SKELETONS } = await import("./js/skeletons.js");
  const SHOW = ["left_shoulder", "right_shoulder", "left_elbow", "right_elbow", "left_wrist", "right_wrist"];
  const out = [];
  for (const d of DETECTORS) {
    try {
      const mod = await d.load();
      const label = await mod.load();
      const r = await mod.detect(c, 0, { minConf: ${minConf}, hands: false });
      const e = best(GESTURES[0], r.people, ${minConf});
      const p = r.people[0];
      const names = p ? SKELETONS[p.fmt].names : [];
      const pts = Object.fromEntries(SHOW.map((n) => [n, p ? p.kpts[names.indexOf(n)].map((v) => Math.round(v * 100) / 100) : null]));
      let drawn = null;
      if (${JSON.stringify(!!outDir)} && p) {
        const k = document.createElement("canvas");
        k.width = c.width; k.height = c.height;
        const g = k.getContext("2d");
        g.drawImage(c, 0, 0);
        g.lineWidth = 6; g.font = "bold 26px sans-serif";
        const col = (n) => (n.startsWith("left") ? "#38bdf8" : "#f59e0b");
        for (const [a, b] of [["left_shoulder", "left_elbow"], ["left_elbow", "left_wrist"], ["right_shoulder", "right_elbow"], ["right_elbow", "right_wrist"], ["left_shoulder", "right_shoulder"]]) {
          g.strokeStyle = col(a); g.setLineDash(pts[a][2] < ${minConf} || pts[b][2] < ${minConf} ? [12, 10] : []);
          g.beginPath(); g.moveTo(pts[a][0], pts[a][1]); g.lineTo(pts[b][0], pts[b][1]); g.stroke();
        }
        g.setLineDash([]);
        for (const n of SHOW) {
          const [x, y, s] = pts[n];
          g.fillStyle = col(n); g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill();
          const txt = n.replace("_", " ") + " " + s.toFixed(2);
          g.lineWidth = 5; g.strokeStyle = "#000"; g.strokeText(txt, x + 14, y - 10); g.fillStyle = "#fff"; g.fillText(txt, x + 14, y - 10);
        }
        drawn = k.toDataURL("image/png");
      }
      out.push({ id: d.id, label, people: r.people.length, pts, e, drawn });
    } catch (err) {
      out.push({ id: d.id, error: String(err.message || err) });
    }
  }
  return { w: c.width, h: c.height, out };
})()`);

console.log(`Ảnh: ${pic} · ${res.w}×${res.h} · ngưỡng ${minConf}`);
for (const r of res.out) {
  if (r.error) { console.log(`\n${r.id}: LỖI ${r.error}`); continue; }
  console.log(`\n${r.id} (${r.label}) · ${r.people} người · chữ X: ${r.e.why}${r.e.missing ? ` (thiếu ${r.e.missing.join(", ")})` : ""}${r.e.room !== undefined && r.e.room !== null ? ` · chỗ trên đầu ${r.e.room}` : ""}`);
  for (const [n, v] of Object.entries(r.pts)) console.log(`  ${n.padEnd(15)} ${v ? `x ${String(Math.round(v[0])).padStart(5)}  y ${String(Math.round(v[1])).padStart(5)}  tin ${v[2].toFixed(2)}${v[2] < minConf ? "  (dưới ngưỡng)" : ""}` : "–"}`);
  if (outDir && r.drawn) {
    mkdirSync(outDir, { recursive: true });
    const f = join(outDir, `${r.id}.png`);
    writeFileSync(f, Buffer.from(r.drawn.split(",")[1], "base64"));
    console.log(`  vẽ: ${f}`);
  }
}
await done(0);
