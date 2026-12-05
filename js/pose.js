// Live pose detection engine. ONE loop takes the visible views in turn, runs the chosen detector (registry
// detectors.js, loaded on first use) and hands the result to draw(). Detections are drawn, not stored:
// they are a view, not data.
import { DETECTORS } from "./detectors.js";

// Read by the loop on every frame; main.js keeps it in line with state.
export const opts = { minConf: 0.5, hands: false, detector: "yolo" };

const loaded = new Map(); // detector id → {mod, label}
const failed = new Map(); // detector id → error (not retried until the page reloads)
let gen = 0; // each start() gets a new generation; an older loop stops at its next step
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// getTargets() → [{i, video}] visible live views; draw(i, people, w, h, hands); onStatus({state, label, fps, …}).
export function start({ getTargets, draw, onStatus }) {
  const my = ++gen;
  const alive = () => my === gen;
  (async () => {
    let k = 0;
    let n = 0;
    let t0 = performance.now();
    let handsMax = 0;
    let idle = false;
    while (alive()) {
      const id = opts.detector;
      let d = loaded.get(id);
      if (!d) {
        if (failed.has(id)) { await sleep(500); continue; }
        onStatus({ state: "loading" });
        try {
          const mod = await DETECTORS.find((x) => x.id === id).load();
          d = { mod, label: await mod.load() };
          loaded.set(id, d);
        } catch (e) {
          failed.set(id, e);
          onStatus({ state: "error", name: e.message || e.name });
          continue;
        }
        n = 0;
        t0 = performance.now();
      }
      const targets = getTargets();
      if (!targets.length) {
        if (!idle) onStatus({ state: "wait", label: d.label }); // say once that nothing is visible
        idle = true;
        await sleep(200);
        continue;
      }
      if (idle) { idle = false; n = 0; t0 = performance.now(); }
      const T = targets[k++ % targets.length];
      const v = T.video;
      if (v.readyState < 2 || !v.videoWidth) { await sleep(30); continue; }
      try {
        const r = await d.mod.detect(v, T.i, opts);
        if (!alive()) break;
        draw(T.i, r.people, v.videoWidth, v.videoHeight, opts.hands ? r.hands : []);
        if (opts.hands) handsMax = Math.max(handsMax, r.hands.length);
      } catch (e) {
        onStatus({ state: "error", name: e.message || e.name });
        break;
      }
      n += 1;
      const now = performance.now();
      if (now - t0 >= 1000) {
        onStatus({ state: "live", label: d.label, fps: Math.round((n * 1000) / (now - t0)), views: targets.length,
          hands: opts.hands, handsSeen: handsMax, detector: id });
        n = 0;
        handsMax = 0;
        t0 = now;
      }
      await sleep(0); // let the page breathe between frames
    }
  })();
}

export function stop() {
  gen += 1;
}
