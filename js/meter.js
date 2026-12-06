// Microphone level meter: a bar that shows the peak level of the chosen microphone, live (like a video shows its
// camera, it reads the stream directly; the level is never state). Red when the sound is near clipping (above
// -1 dBFS), so the gain can be set before recording. Nothing is played to the speakers.
import { el } from "./dom.js";

const FLOOR = -60; // dBFS at the left end of the bar

export function meter(getStream) {
  const fill = el("span", { class: "fill" });
  const db = el("output");
  const row = el("div", { class: "meter" }, el("span", { class: "bar" }, fill), db);
  let ctx = null;
  let src = null;
  let an = null;
  let buf = null;
  let cur = null; // the stream being measured
  let raf = 0;
  let hold = FLOOR;

  const wake = () => { if (ctx?.state === "suspended") ctx.resume(); }; // Chrome starts audio only after a click or key
  document.addEventListener("pointerdown", wake);
  document.addEventListener("keydown", wake);

  function frame() {
    raf = requestAnimationFrame(frame);
    const stream = getStream();
    if (stream !== cur) {
      src?.disconnect();
      src = null;
      cur = stream;
      if (stream) {
        ctx ||= new AudioContext();
        wake();
        an ||= Object.assign(ctx.createAnalyser(), { fftSize: 2048 });
        buf ||= new Float32Array(an.fftSize);
        src = ctx.createMediaStreamSource(stream);
        src.connect(an); // analyser only: not connected to the speakers
      }
    }
    if (!src) return;
    an.getFloatTimeDomainData(buf);
    let peak = 0;
    for (let k = 0; k < buf.length; k++) peak = Math.max(peak, Math.abs(buf[k]));
    const d = peak > 0 ? 20 * Math.log10(peak) : FLOOR;
    hold = Math.max(d, hold - 0.6); // falls back slowly so short attacks stay readable
    fill.style.width = `${Math.max(0, Math.min(100, ((hold - FLOOR) / -FLOOR) * 100))}%`;
    fill.classList.toggle("clip", hold > -1);
    db.textContent = hold <= FLOOR ? "−∞ dB" : `${hold.toFixed(0)} dB`;
  }

  return {
    row,
    run(on) { // on while the microphone is live
      row.hidden = !on;
      if (on && !raf) frame();
      if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        src?.disconnect();
        src = null;
        cur = null;
        hold = FLOOR;
      }
    },
  };
}
