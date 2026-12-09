// "Remember the last 90 seconds" in the menu (memory.js): on / off; what is kept right now (once a second: which parts,
// how many seconds of 90, how much memory); the save button; the save key and "Use a pedal…" (keys.js learns the key a
// pedal sends); the countdown gesture (gesture.js) with its drawing (from the registry's figure) and, once a second,
// why it is not seen yet in each view (the model's confidences, room above the head, the picture's brightness); the
// last save.
// Built once; update(state) changes texts and classes only.
import { el, svg } from "./dom.js";
import { t } from "./strings.js";
import { keyLabel } from "./keys.js";
import { GESTURES, ROOM_MIN } from "./gesture.js";
import { PAGE_OPENED } from "./clock.js";
import { KEEP_MS } from "./memory.js";

const N = Math.round(KEEP_MS / 1000); // 90

const G = GESTURES[0];

// The gesture drawn from its registry figure (viewBox 0 0 40 56).
function figure(f) {
  const [cx, cy, r] = f.head;
  return svg("svg", { viewBox: "0 0 40 56", class: "gfig", "aria-hidden": "true" },
    svg("circle", { cx, cy, r }),
    ...f.lines.map(([[x1, y1], [x2, y2]]) => svg("line", { x1, y1, x2, y2 })));
}

// "2 views + sound + whole screen + skeleton" from what memory.js says it keeps.
function what(info, s, L) {
  const n = info.parts.filter((p) => p.kind === "view").length;
  return [n ? t("rec_part_views", L, { n }) : "", info.parts.some((p) => p.kind === "audio") ? t("rec_part_audio", L) : "",
    info.parts.some((p) => p.kind === "screen") ? t("rec_part_screen", L) : "", s.poseOn ? t("rec_part_skel", L) : ""].filter(Boolean).join(" + ");
}

const wallTime = (ms, L) => new Date(Date.parse(PAGE_OPENED) + ms).toLocaleTimeString(L === "vi" ? "vi-VN" : "en-GB");

// label(key, notes) = the panel's small label with its own ⓘ note: [label element, note box].
// One view's "why not yet" line: {i, why, conf, missing, room, light}.
function whyLine(x, s, L) {
  const num = (v) => (L === "vi" ? v.toFixed(2).replace(".", ",") : v.toFixed(2));
  const parts = (x.missing || []).map((n) => `${t(`pt_${n}`, L)} ${num(x.conf[n])}`).join(", ");
  const bits = [t(`g_${x.why}`, L, { n: x.i + 1, parts, min: num(s.poseMinConf) })];
  if (x.room !== null && x.room !== undefined && x.room < ROOM_MIN) bits.push(t("g_room", L));
  if (x.light !== null && x.light !== undefined) bits.push(t("g_light", L, { p: Math.round(x.light * 100) }));
  return bits.join(" · ");
}

export function buildMemoryBox({ dispatch, getState, onMemory, onMemSave, memInfo, gestureNow, label }) {
  const toggle = el("button", { class: "big memtoggle", onclick: onMemory });
  const live = el("p", { class: "muted small memlive" });
  const save = el("button", { class: "memsave", onclick: onMemSave });
  const keyNow = el("kbd", { class: "memkey" });
  const learn = el("button", { class: "mini", onclick: () => dispatch({ type: "memLearn", on: !getState().memLearn }) });
  const learning = el("p", { class: "small memlearning" });
  const gName = el("span", { class: "small" });
  const gBtn = el("button", { onclick: () => dispatch({ type: "gesture", on: !getState().gestureOn }) });
  const gWarn = el("p", { class: "small warn" });
  const gNow = el("div", { class: "gnow small" });
  const last = el("p", { class: "muted small memlast" });
  const root = el("div", { class: "membox" },
    toggle, live, save,
    ...label("mem_key_head", ["mem_key_note"]), el("div", { class: "memkeyrow" }, keyNow, learn), learning,
    ...label("mem_gesture_head", ["gesture_note"]), el("div", { class: "gest" }, figure(G.figure), gName), gBtn, gWarn, gNow,
    last);

  function update(s) {
    const L = s.lang;
    toggle.textContent = t(s.memOn ? "mem_off" : "mem_on", L);
    toggle.classList.toggle("on", s.memOn);
    const info = memInfo();
    if (!s.memOn || !info) {
      live.textContent = t("mem_idle", L);
    } else if (!info.parts.length) {
      live.textContent = t("mem_nothing", L);
    } else {
      const have = info.have_ms >= KEEP_MS ? t("mem_have_full", L, { n: N }) : t("mem_have", L, { s: Math.floor(info.have_ms / 1000), n: N });
      const errs = info.parts.filter((p) => p.error).map((p) => t("mem_part_error", L, { n: p.view ?? "–", why: p.error }));
      live.textContent = [t("mem_live", L, { what: what(info, s, L), have, mb: Math.round(info.bytes / 1e6) }), ...errs].join(" · ");
    }
    live.classList.toggle("live", s.memOn);
    save.textContent = `${t("mem_save", L, { n: N })} · ${keyLabel(s.memKey)}`;
    save.disabled = !s.memOn || s.memSaving;
    keyNow.textContent = keyLabel(s.memKey);
    learn.textContent = t(s.memLearn ? "mem_learn_cancel" : "mem_learn", L);
    learning.hidden = !s.memLearn;
    learning.textContent = s.memLearn?.taken ? t("mem_key_taken", L, { key: keyLabel(s.memLearn.taken) }) : t("mem_learning", L);
    learning.classList.toggle("warn", !!s.memLearn?.taken);
    gName.textContent = t(G.key, L);
    gBtn.textContent = t(s.gestureOn ? "gesture_off" : "gesture_on", L);
    gBtn.classList.toggle("on", s.gestureOn);
    gWarn.hidden = !(s.gestureOn && !s.poseOn);
    gWarn.textContent = t("gesture_needs_pose", L);
    gNow.hidden = !(s.gestureOn && s.poseOn);
    if (!gNow.hidden) {
      const now = gestureNow();
      gNow.replaceChildren(el("b", {}, t("g_now_head", L)),
        ...(now.length ? now.map((x) => el("p", { class: x.why === "ok" ? "ok" : "" }, whyLine(x, s, L))) : [el("p", {}, t("g_now_none", L))]));
    }
    const M = s.memLast;
    const via = M ? t(`via_${M.via}`, L) : "";
    last.hidden = !M;
    last.textContent = !M ? "" : M.off ? t("mem_last_off", L, { via, time: wallTime(M.ms, L) })
      : M.error ? t("mem_last_error", L, { why: M.error })
      : M.seconds === null ? "" : t("mem_last", L, { time: wallTime(M.ms, L), s: Math.round(M.seconds), n: M.files, via });
  }

  return { el: root, update };
}
