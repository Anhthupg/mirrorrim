// "Photos and video" as one visual table, so what each button saves is SEEN (6/12/2026: the whole-screen video,
// skeleton included, existed but was a checkbox lost among sentences; the user took four screen photos to get the
// skeleton and thought video could not do it). Two columns, the same two pictures for photo and for video:
//              EACH VIEW (separate files, clean)   WHOLE SCREEN (one file, as seen, skeleton)
//   ◉ Photo    [◉ Photo]                           [◉ Photo]
//   ● Video    [✓1] [✓2] … which views               [✓ whole screen]
//   ♪ Sound    the microphone, or "none chosen"
//   [● Start recording]   what is being recorded, time
// Built once; update(state) changes texts, classes and the two pictures (redrawn only when what they show changes).
import { el } from "./dom.js";
import { t } from "./strings.js";
import { MAX_VIEWS, activeSlots, effectiveFocus } from "./layouts.js";
import { allNames, micNames } from "./names.js";
import { palette } from "./palettes.js";
import { eachMini, screenMini } from "./minis.js";

export function buildCaptureBox({ dispatch, getState, onSnapViews, onSnapScreen, onRecord, stageAspect, viewAspects, canRecord, canSave, recWhat, clock }) {
  const pic = { each: el("div", { class: "cappic" }), screen: el("div", { class: "cappic" }) };
  const head = { each: el("b"), screen: el("b") };
  const sub = { each: el("span", { class: "capsub" }), screen: el("span", { class: "capsub" }) };
  const rowPhoto = el("span", { class: "caprow" });
  const rowVideo = el("span", { class: "caprow" });
  const rowSound = el("span", { class: "caprow" });
  const snapEach = el("button", { class: "shoot each", onclick: onSnapViews });
  const snapScreen = el("button", { class: "shoot screen", onclick: onSnapScreen });
  const chips = Array.from({ length: MAX_VIEWS }, (_, i) => el("button", { class: "chip", onclick: () => dispatch({ type: "recView", i }) }));
  const screenChip = el("button", { class: "chip wide", onclick: () => dispatch({ type: "recScreen", on: !getState().recScreen }) });
  const sound = el("span", { class: "capsound" });
  const recBtn = el("button", { class: "rec", onclick: onRecord });
  const recLine = el("p", { class: "muted reclive" }); // right after the button (the smoke test reads it there)
  const root = el("div", { class: "capbox" },
    el("span"),
    el("div", { class: "caph" }, pic.each, head.each, sub.each),
    el("div", { class: "caph" }, pic.screen, head.screen, sub.screen),
    rowPhoto, snapEach, snapScreen,
    rowVideo, el("div", { class: "chips" }, ...chips), screenChip,
    rowSound, sound,
    el("div", { class: "capgo" }, recBtn, recLine));

  let picKey = "";

  function update(s) {
    const L = s.lang;
    const act = activeSlots(s);
    const names = allNames(s);
    const aspect = Math.round(stageAspect() * 10) / 10;
    const aspects = viewAspects();
    const key = [act.join(","), s.recViews.join(","), s.layout, effectiveFocus(s), aspect, s.poseOn, s.palette,
      act.map((i) => (aspects[i] || 0).toFixed(2)).join(",")].join("|");
    if (key !== picKey) {
      picKey = key;
      pic.each.replaceChildren(eachMini(act, s.recViews, aspects));
      pic.screen.replaceChildren(screenMini(s.layout, act.length ? act : [0], effectiveFocus(s), aspect, { pose: s.poseOn, pal: palette(s.palette), aspects }));
    }
    head.each.textContent = t("cap_each", L);
    sub.each.textContent = t("cap_each_sub", L);
    head.screen.textContent = t("cap_screen", L);
    sub.screen.textContent = t(s.poseOn ? "cap_screen_sub" : "cap_screen_sub_nopose", L);
    rowPhoto.textContent = t("cap_photo", L);
    rowVideo.textContent = t("cap_video", L);
    rowSound.textContent = t("cap_sound", L);
    const any = act.length > 0;
    for (const b of [snapEach, snapScreen]) {
      b.textContent = t("cap_shoot", L);
      b.disabled = !canSave || !any;
    }
    chips.forEach((c, i) => {
      c.hidden = !s.slots[i];
      c.textContent = `${s.recViews[i] ? "✓" : "○"} ${i + 1}`;
      c.title = names[s.slots[i]] || "";
      c.classList.toggle("on", s.recViews[i]);
      c.disabled = !!s.rec;
    });
    screenChip.textContent = `${s.recScreen ? "✓" : "○"} ${t("cap_screen_short", L)}`;
    screenChip.classList.toggle("on", s.recScreen);
    screenChip.disabled = !!s.rec;
    const live = s.micStatus.state === "live";
    sound.textContent = live ? `♪ ${micNames(s)[s.mic] || ""}` : t("cap_sound_none", L);
    sound.classList.toggle("on", live);
    recBtn.textContent = t(s.rec ? "cap_stop" : "cap_go", L);
    recBtn.classList.toggle("on", !!s.rec);
    recBtn.disabled = !canRecord;
    recLine.textContent = !canRecord ? t("no_fs", L) : s.rec ? t("recording", L, { what: recWhat(s, L), time: clock(Date.now() - s.rec.at) }) : s.notice;
  }

  return { el: root, update };
}
