// Shared MediaPipe Tasks Vision loader (Google, Apache-2.0, vendored in vendor/mediapipe): loaded once for all tasks.
const MP_DIR = new URL("../vendor/mediapipe/", import.meta.url).href;
let cached = null;

export function vision() {
  cached ||= (async () => {
    const mod = await import(MP_DIR + "vision_bundle.mjs");
    return { mod, fileset: await mod.FilesetResolver.forVisionTasks(MP_DIR + "wasm") };
  })().catch((e) => { cached = null; throw e; });
  return cached;
}

// Create a task on the GPU, falling back to the CPU → {task, delegate}.
export async function create(Task, options) {
  const { fileset } = await vision();
  let last = null;
  for (const delegate of ["GPU", "CPU"]) {
    try {
      return { task: await Task.createFromOptions(fileset, { ...options, baseOptions: { ...options.baseOptions, delegate } }), delegate };
    } catch (e) {
      last = e;
    }
  }
  throw last || new Error("MediaPipe");
}

// Draw a video frame letterboxed into a square canvas; returns q → [x, y] mapping normalized points back to video pixels.
export function square(ctx, video) {
  const N = ctx.canvas.width;
  const W = video.videoWidth;
  const H = video.videoHeight;
  const s = Math.min(N / W, N / H);
  const dx = (N - W * s) / 2;
  const dy = (N - H * s) / 2;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, N, N);
  ctx.drawImage(video, dx, dy, W * s, H * s);
  return (q) => [(q.x * N - dx) / s, (q.y * N - dy) / s];
}
