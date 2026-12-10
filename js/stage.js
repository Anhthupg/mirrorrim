// The stage: one tile per view (video + pose canvas + caption), placed where layouts.js arrange() says, each tile
// exactly its picture's shape (read from the video itself: a phone turned upright becomes 9:16 at once).
// Built once; update(state) only moves tiles and swaps streams, so playing video is never rebuilt. It runs again when
// the stage changes size (menu hidden, window, full screen) and when a picture changes shape.
// scene() describes what is on screen right now, for the whole-screen snapshot and recording (composite.js).
import { t } from "./strings.js";
import { MAX_VIEWS, activeSlots, effectiveFocus, arrange, present } from "./layouts.js";
import { allNames, shownMirrored } from "./names.js";
import { el } from "./dom.js";
import * as overlay from "./overlay.js";
import { APP } from "./brand.js";
import { palette } from "./palettes.js";
import { measure } from "./angles.js";
import { ms } from "./clock.js";
import { KEEP_MS } from "./memory.js";

const TOAST_MS = 4000; // how long a "saved" message stays

// The stage message about saving the last 90 seconds: [text, class] or ["", ""].
function toastText(s) {
  const L = s.lang;
  if (s.memSaving) return [t("mem_t_saving", L, { n: Math.round(KEEP_MS / 1000) }), "busy"];
  const M = s.memLast;
  if (!M || ms() - M.ms > TOAST_MS) return ["", ""];
  if (M.off) return [t("mem_t_off", L), "error"];
  if (M.error) return [t("mem_t_error", L, { why: M.error }), "error"];
  if (M.seconds === null) return ["", ""];
  return [t(M.seconds < KEEP_MS / 1000 - 1 ? "mem_t_short" : "mem_t_saved", L, { s: Math.round(M.seconds), n: M.files }), "ok"];
}

const viewFilter = (a) => (a.bright === 100 && a.contrast === 100 ? "none" : `brightness(${a.bright}%) contrast(${a.contrast}%)`);

// getCue(i) → the countdown gesture's ring for view i (gesture.js tracker cue()), or null.
export function buildStage(root, { dispatch, getState, getStream, onShape = () => {}, getCue = () => null }) {
  const stage = el("main", { class: "stage" });
  const tiles = Array.from({ length: MAX_VIEWS }, (_, i) => {
    const v = el("video", { autoplay: "", playsinline: "" });
    v.muted = true;
    const canvas = el("canvas", { class: "pose" });
    const capName = el("span");
    const cap = el("div", { class: "cap" }, el("b", { class: "num" }, String(i + 1)), capName);
    const miss = el("p", { class: "miss" }); // its camera was unplugged during the session (layouts.js activeSlots)
    const tile = el("div", { class: "tile", onclick: () => dispatch({ type: "pick", i }) }, v, canvas, cap, miss);
    v.addEventListener("resize", () => update(getState())); // the picture arrived or changed shape (phone turned)
    stage.append(tile);
    return { tile, v, canvas, cap, capName, miss };
  });
  const black = el("div", { class: "black" });
  // A large message across the stage when the last 90 seconds are being saved or were saved (memory.js): the player may
  // be far from the screen, with the menu hidden.
  const toast = el("div", { class: "toast" });
  let toastTimer = null;
  const emptyText = el("p");
  const empty = el("div", { class: "empty" }, el("img", { class: "logo", src: "logo.svg", alt: APP.name }), emptyText);
  stage.append(black, empty, toast);
  root.append(stage);
  new ResizeObserver(() => update(getState())).observe(stage); // the layout depends on the stage size

  // Each shown view's picture shape (width / height), from the video playing in it; none yet = not in the list.
  function viewAspects() {
    const out = {};
    tiles.forEach((T, i) => { if (T.v.srcObject && T.v.videoWidth && T.v.videoHeight) out[i] = T.v.videoWidth / T.v.videoHeight; });
    return out;
  }
  let shapeKey = "";

  function update(s) {
    const names = allNames(s);
    const act = activeSlots(s);
    const f = effectiveFocus(s);
    tiles.forEach((T, i) => { // streams first: the shapes are read from the videos
      const stream = s.slots[i] ? getStream(s.slots[i]) : null;
      if (T.v.srcObject !== stream) T.v.srcObject = stream;
    });
    const box = stage.getBoundingClientRect();
    const aspects = viewAspects();
    const arr = arrange(s.layout, act, f, { W: box.width, H: box.height, aspects });
    tiles.forEach((T, i) => {
      const r = arr.rects[i];
      T.tile.hidden = !r;
      if (r) Object.assign(T.tile.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      T.v.style.filter = viewFilter(s.adjust[i]);
      T.v.classList.toggle("mirror", shownMirrored(s, i));
      T.canvas.classList.toggle("mirror", shownMirrored(s, i));
      T.tile.classList.toggle("focus", s.layout === "focus" && i === f && act.length > 1);
      T.cap.hidden = !s.slots[i];
      const gone = !!s.slots[i] && !present(s, s.slots[i]);
      T.capName.textContent = s.slots[i] ? names[s.slots[i]] || s.seen[s.slots[i]] || "" : "";
      T.miss.hidden = !gone;
      if (gone) T.miss.textContent = t("tile_missing", s.lang, { n: i + 1, name: s.seen[s.slots[i]] || t("cam_word", s.lang) });
    });
    black.hidden = s.screenOn;
    empty.hidden = act.length > 0;
    emptyText.textContent = t("empty_stage", s.lang);
    const [text, cls] = toastText(s);
    toast.hidden = !text;
    toast.textContent = text;
    toast.className = `toast ${cls}`;
    clearTimeout(toastTimer);
    if (text && !s.memSaving) toastTimer = setTimeout(() => update(getState()), TOAST_MS - (ms() - s.memLast.ms) + 50);
    if (!s.poseOn) clearPose();
    const key = [aspect().toFixed(1), ...act.map((i) => (aspects[i] || 0).toFixed(2))].join("|");
    if (key !== shapeKey) { shapeKey = key; onShape(); } // the menu's pictures follow the stage's and the views' shapes
  }

  // ---- pose overlay: detections are drawn straight onto the tiles, not stored in state ----
  // Views shown in the layout. While the screen is black detection pauses, except while recording (the skeleton
  // file keeps going; the drawing stays hidden under the black).
  const poseTargets = () => (getState().screenOn || getState().rec
    ? tiles.map((T, i) => ({ i, video: T.v, T })).filter((x) => !x.T.tile.hidden && x.T.v.srcObject && x.T.v.videoWidth)
    : []);

  function drawPose(i, people, vw, vh, hands = []) {
    const s = getState();
    if (!s.poseOn) return overlay.clear(tiles[i].canvas);
    const angles = s.anglesOn && s.angleViews[i] ? measure(people, hands, s.angleSel, s.poseMinConf) : [];
    overlay.draw(tiles[i].canvas, tiles[i].tile.getBoundingClientRect(), { people, hands, vw, vh, minConf: s.poseMinConf,
      pal: palette(s.palette), angles, mirror: shownMirrored(s, i), cue: getCue(i) });
  }

  function clearPose() {
    tiles.forEach((T) => overlay.clear(T.canvas));
  }

  // What is on screen now, in CSS pixels of the stage (positions read from the laid-out tiles; mirror and display
  // adjustment from state, as update() applies them).
  function scene() {
    const s = getState();
    const box = stage.getBoundingClientRect();
    return {
      w: box.width,
      h: box.height,
      black: !s.screenOn,
      tiles: tiles.flatMap((T, i) => {
        if (T.tile.hidden || !s.slots[i]) return [];
        const r = T.tile.getBoundingClientRect();
        return [{ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, video: T.v,
          pose: s.poseOn ? T.canvas : null, mirror: shownMirrored(s, i), filter: viewFilter(s.adjust[i]) }];
      }),
    };
  }

  // The camera's own picture of view i (full size, never mirrored, no display adjustment) → PNG blob, or null.
  function frame(i) {
    const v = tiles[i].v;
    if (!v.videoWidth) return null;
    const c = document.createElement("canvas"); // not put in the page
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    return new Promise((res) => c.toBlob(res, "image/png"));
  }

  // Mean brightness (0–1, sRGB) of view i's picture right now, from a 32 × 18 copy; null without a picture. Measured
  // for the gesture's "why not yet" line, so "too dark?" is answered with a number, not a guess.
  const lum = document.createElement("canvas"); // not put in the page
  lum.width = 32;
  lum.height = 18;
  const lumCtx = lum.getContext("2d", { willReadFrequently: true });
  function brightness(i) {
    const v = tiles[i].v;
    if (!v.srcObject || !v.videoWidth) return null;
    lumCtx.drawImage(v, 0, 0, 32, 18);
    const d = lumCtx.getImageData(0, 0, 32, 18).data;
    let sum = 0;
    for (let k = 0; k < d.length; k += 4) sum += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
    return sum / (d.length / 4) / 255;
  }

  // The views' video elements on screen (for reading a phone's QR code from any of them).
  const videos = () => tiles.filter((T) => !T.tile.hidden && T.v.srcObject && T.v.videoWidth).map((T) => T.v);

  // The stage's shape (width / height), for the menu's pictures of layouts and of the whole screen.
  const aspect = () => { const b = stage.getBoundingClientRect(); return b.width && b.height ? b.width / b.height : 16 / 10; };

  return { update, poseTargets, drawPose, clearPose, scene, frame, videos, aspect, viewAspects, brightness };
}
