// The whole screen as seen, drawn into one canvas: used by "Snapshot the whole screen" and by the whole-screen
// recording. It draws from the stage's scene() (where each shown view sits, its video, its skeleton canvas, mirrored
// and adjusted as on screen) and is black while the screen is turned off. No captions: it is the player's view, as
// in "Show to player". The canvas is never put in the page.
const TILE_BG = "#070b12"; // as .tile in css/app.css
// import.meta.resolve goes through the page's import map, so the worker is fetched at its versioned address too
// (tools/stamp.mjs); browsers without it get the plain address.
const TICK_URL = import.meta.resolve?.("./tick-worker.js") ?? new URL("./tick-worker.js", import.meta.url).href;

// scene = {w, h, black, tiles: [{x, y, w, h, video, pose, mirror, filter}]} in CSS pixels of the stage.
export function drawScene(ctx, sc, W, H) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = "none";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  if (sc.black || !sc.w || !sc.h) return;
  const k = Math.min(W / sc.w, H / sc.h); // the stage fitted into the canvas (if the window changed size since)
  const ox = (W - sc.w * k) / 2;
  const oy = (H - sc.h * k) / 2;
  for (const T of sc.tiles) {
    const x = ox + T.x * k;
    const y = oy + T.y * k;
    const w = T.w * k;
    const h = T.h * k;
    ctx.fillStyle = TILE_BG;
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    if (T.mirror) { ctx.translate(x + w, y); ctx.scale(-1, 1); } else ctx.translate(x, y); // video and skeleton flip together
    const vw = T.video.videoWidth;
    const vh = T.video.videoHeight;
    if (vw && vh) { // object-fit: contain, as on screen
      const s = Math.min(w / vw, h / vh);
      ctx.filter = T.filter;
      ctx.drawImage(T.video, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s);
      ctx.filter = "none";
    }
    if (T.pose?.width) ctx.drawImage(T.pose, 0, 0, w, h);
    ctx.restore();
  }
}

const even = (x) => Math.max(2, 2 * Math.round(x / 2));

// A snapshot of the screen at the screen's own sharpness (stage size × device pixel ratio) → PNG blob.
export function snapshot(sc) {
  const dpr = window.devicePixelRatio || 1;
  const canvas = document.createElement("canvas");
  canvas.width = even(sc.w * dpr);
  canvas.height = even(sc.h * dpr);
  drawScene(canvas.getContext("2d"), sc, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png"));
}

// A live stream of the screen for recording: the canvas size is fixed at the start (stage size × device pixel
// ratio, at most 1920 × 1080), so the video never changes size; if the window is resized later, the stage is
// fitted into it. Frames are drawn on a worker's timer (keeps going when the window is covered).
export function stream(getScene, { fps = 30, maxW = 1920, maxH = 1080 } = {}) {
  const sc = getScene();
  const k = Math.min(window.devicePixelRatio || 1, maxW / sc.w, maxH / sc.h);
  const canvas = document.createElement("canvas");
  canvas.width = even(sc.w * k);
  canvas.height = even(sc.h * k);
  const ctx = canvas.getContext("2d");
  let frames = 0;
  const draw = () => { drawScene(ctx, getScene(), canvas.width, canvas.height); frames += 1; };
  draw();
  const out = canvas.captureStream(fps);
  const tick = new Worker(TICK_URL);
  tick.onmessage = draw;
  tick.postMessage(Math.round(1000 / fps));
  return {
    stream: out,
    width: canvas.width,
    height: canvas.height,
    frames: () => frames,
    stop() {
      tick.terminate();
      out.getTracks().forEach((tr) => tr.stop());
    },
  };
}
