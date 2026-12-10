// The control panel (left, collapsible). Built ONCE from the registries (STRINGS, LAYOUTS, RESOLUTIONS,
// VIEW_FILTERS, CAM_CONTROLS, MAX_VIEWS); update(state) only changes text, values and classes, so an open
// dropdown or a dragged slider is never rebuilt under the user. The one rebuilt part is a view's camera-settings
// block, and only when that camera's capabilities change. (Also from PALETTES, SHARE_GUIDE and the microphone list.)
// Visual first (6/12/2026, «cái menu nó chữ quá»): every section has a symbol (SECTIONS); long explanations sit behind
// an ⓘ button and open in place (all of the text stays reachable, none is cut); layouts are pictures (minis.js);
// photos and video are one table with pictures (capture-box.js).
import { t, SHARE_GUIDE } from "./strings.js";
import { MAX_VIEWS, LAYOUTS, RESOLUTIONS, activeSlots, effectiveFocus, present, seenNow } from "./layouts.js";
import { VIEW_FILTERS, CAM_CONTROLS, defaultAdjust } from "./controls.js";
import { allNames, micNames, isShare } from "./names.js";
import { el, slider, clock } from "./dom.js";
import { DETECTORS } from "./detectors.js";
import { PALETTES } from "./palettes.js";
import { meter } from "./meter.js";
import { buildJointPicker } from "./joint-picker.js";
import { buildPhonePair } from "./phone-pair.js";
import { buildCaptureBox } from "./capture-box.js";
import { buildMemoryBox } from "./memory-box.js";
import { layoutMini } from "./minis.js";
import { APP, BUILD } from "./brand.js";

// Sections of the menu, in order: symbol + title key (plain Unicode symbols, no emoji).
const SECTIONS = { src: "▣", layout: "▦", capture: "●", mem: "⟲", mic: "♪", pose: "⌖", angles: "∠" };

const SHARE_PICK = "pick:share"; // list entry that asks Chrome for a screen/window instead of naming a camera
const PHONE_PICK = "pick:phone"; // list entry that starts connecting a phone to this view (phone-link.js)

// What the small status line of a view says (pure).
function statusText(s, id, L) {
  if (!id) return ["", ""];
  if (!present(s, id)) return [t(seenNow(s, id) ? "missing" : "missing_hidden", L), "error"];
  const st = s.status[id];
  if (!st) return ["", ""];
  if (st.state === "live" && st.still) return [t("st_phone_still", L), "error"]; // a phone sending no picture
  if (st.state === "live" && st.kbps != null) { // a phone: what arrives over the network
    return [t("st_phone", L, { w: st.w, h: st.h, fps: st.fps, mbps: (st.kbps / 1000).toFixed(1), jb: st.jb ?? "?" }), "live"];
  }
  if (st.state === "live") return [`${st.w} × ${st.h} · ${st.fps}/s`, "live"];
  if (st.state === "opening") return [t("opening", L) + (st.attempt ? ` (${t("attempt", L, { n: st.attempt })})` : ""), "opening"];
  return [`${t("error", L)}: ${errText(st.name, L)}`, "error"];
}

// An error name in words: the microphone's own wording first (mic_err_*), then the general one (err_*).
function errText(name, L, prefix = "") {
  for (const key of [`${prefix}err_${name}`, `err_${name}`]) if (t(key, L) !== key) return t(key, L);
  return name;
}

function micText(s, L) {
  const M = s.micStatus;
  if (M.state === "live") {
    const proc = M.on?.length ? t("mic_proc_on", L, { list: M.on.join(", ") }) : t("mic_proc_off", L);
    return [t("mic_live", L, { rate: M.rate ? Math.round(M.rate / 100) / 10 : "?", ch: M.ch ?? "?", proc }), "live"];
  }
  if (M.state === "opening") return [t("opening", L), "opening"];
  if (M.state === "error") return [`${t("error", L)}: ${errText(M.name, L, "mic_")}`, "error"];
  return ["", ""];
}

// "3 views + sound + whole screen + skeleton" while recording.
function recWhat(s, L) {
  const P = s.rec.parts;
  return [P.views ? t("rec_part_views", L, { n: P.views }) : "", P.audio ? t("rec_part_audio", L) : "",
    P.screen ? t("rec_part_screen", L) : "", s.poseOn ? t("rec_part_skel", L) : ""].filter(Boolean).join(" + ");
}

function poseText(s, L) {
  const P = s.pose;
  return P.state === "loading" ? t("pose_loading_model", L)
    : P.state === "live" ? t("pose_live", L, { ep: P.label, fps: P.fps, views: P.views })
    : P.state === "wait" ? t("pose_wait", L)
    : P.state === "error" ? t("pose_error", L, { name: P.name }) : "";
}

function handText(s, L) {
  const H = s.handStatus;
  const P = s.pose;
  if (!s.handsOn) return "";
  if (s.detector === "holistic") { // Holistic finds hands itself
    return P.state === "live" && P.hands ? (P.handsSeen ? t("hands_seen", L, { n: P.handsSeen, d: "Holistic" }) : t("hands_none_holistic", L)) : "";
  }
  if (H.state === "loading") return t("hands_loading", L);
  if (H.state === "error") return t("hands_error", L, { name: H.name });
  if (H.state !== "ready") return "";
  if (P.state === "live" && P.hands) return P.handsSeen ? t("hands_seen", L, { n: P.handsSeen, d: H.delegate }) : t("hands_none", L);
  return t("hands_ready", L, { d: H.delegate });
}

export function buildPanel(root, api) {
  const { dispatch, getState } = api;
  const T = {}; // element → string key, filled each update (simple texts)
  const txt = (key, tag = "span", attrs = {}) => { const e = el(tag, attrs); T[key] = [...(T[key] || []), e]; return e; };
  // An ⓘ button and the note it opens in place (the notes' words come from STRINGS; extra elements may be added).
  const note = (keys, ...extra) => {
    const box = el("div", { class: "secnote" }, ...keys.map((k) => txt(k, "p", { class: "muted small" })), ...extra);
    box.hidden = true;
    const btn = el("button", { class: "ibtn", "aria-expanded": "false", onclick: () => {
      box.hidden = !box.hidden;
      btn.classList.toggle("on", !box.hidden);
      btn.setAttribute("aria-expanded", String(!box.hidden));
    } }, "ⓘ");
    return { btn, box };
  };
  // A section: its title (symbol + words; a click folds it away or opens it, remembered in state.secClosed), its ⓘ
  // note if it has one, and its body.
  const groups = [];
  const section = (id, notes, ...body) => {
    const n = notes.length ? note(notes) : null;
    const title = el("button", { class: "sectitle", "aria-expanded": "true", onclick: () => dispatch({ type: "secToggle", id }) },
      el("span", { class: "secico" }, SECTIONS[id]), txt(`sec_${id}`), el("span", { class: "caret" }));
    const bodyEl = el("div", { class: "secbody" }, ...(n ? [n.box] : []), ...body);
    const sec = el("section", { class: "sec" }, el("div", { class: "sechead" }, el("h2", {}, title), ...(n ? [n.btn] : [])), bodyEl);
    groups.push({ id, sec, bodyEl, title, btn: n?.btn });
    return sec;
  };
  // A small label inside a section, with its own ⓘ note.
  const label = (key, notes = [], ...extra) => {
    const n = note(notes, ...extra);
    return [el("div", { class: "sublabel" }, txt(key, "span", { class: "small muted" }), n.btn), n.box];
  };

  const railBtn = el("button", { class: "railbtn", onclick: () => dispatch({ type: "side", open: true }) }, "☰");
  const langBtn = el("button", { class: "lang", onclick: () => dispatch({ type: "lang", lang: getState().lang === "vi" ? "en" : "vi" }) });
  const hideBtn = el("button", { class: "hide", onclick: () => dispatch({ type: "side", open: false }) });
  const allowBtn = el("button", { class: "primary", onclick: api.onAllow });
  const found = el("p", { class: "muted" });

  // ---- one card per view ----
  const views = Array.from({ length: MAX_VIEWS }, (_, i) => {
    const name = el("span", { class: "slotname" });
    const st = el("span", { class: "st" });
    const retry = el("button", { class: "mini retry", onclick: () => { const id = getState().slots[i]; if (id) api.onReopen(id); } });
    const sel = el("select", { class: "camsel", onchange: (e) => {
      const v = e.target.value;
      if (v !== SHARE_PICK && v !== PHONE_PICK) return dispatch({ type: "slot", i, id: v || null });
      e.target.value = getState().slots[i] || ""; // the list shows the share / phone once it is connected
      if (v === SHARE_PICK) api.onShare(i);
      else api.onPhone(i);
    } });
    const mir = el("input", { type: "checkbox", onchange: () => dispatch({ type: "mirror", i }) });
    const share = el("button", { class: "share", onclick: () => { // this view shows a share: stop it; otherwise: share into it
      if (isShare(getState().slots[i])) dispatch({ type: "slot", i, id: null });
      else api.onShare(i);
    } });
    const filters = VIEW_FILTERS.map((f) => ({ f, ...slider({ ...f, fmt: (v) => `${v}%`,
      preview: (value) => dispatch({ type: "adjust", i, id: f.id, value, preview: true }),
      commit: (value) => dispatch({ type: "adjust", i, id: f.id, value }) }) }));
    const reset = el("button", { class: "mini", onclick: () => {
      const d = defaultAdjust();
      VIEW_FILTERS.forEach((f) => dispatch({ type: "adjust", i, id: f.id, value: d[f.id] }));
    } });
    const camBox = el("div", { class: "camctl" });
    const mirLabel = el("label", { class: "mir" }, mir, el("span", { class: "ico" }, "⇋"), txt("mirror"));
    const mirNote = txt("share_note", "span", { class: "muted small" });
    const pairHolder = el("div"); // the "connect a phone" box sits here while this view is being connected
    const adj = el("details", { class: "adj" }, el("summary", {}, el("span", { class: "ico" }, "◐"), txt("adjust")), ...filters.map((x) => x.row),
      el("div", { class: "rowr" }, reset), txt("f_note", "p", { class: "muted small" }), txt("cam_head", "h3"), camBox);
    // an empty view shows only its list (and the share button, for when Chrome wants a click of its own)
    const card = el("div", { class: "slot" },
      el("div", { class: "slothead" }, name, el("span", { class: "stwrap" }, st, retry)), sel, pairHolder,
      el("div", { class: "slotbtns" }, mirLabel, share), mirNote, adj);
    return { card, name, st, retry, sel, pairHolder, mir, mirLabel, mirNote, share, adj, filters, reset, camBox, camKey: "", cams: [] };
  });

  // camera-settings block of one view: rebuilt only when that camera's capabilities change
  function buildCam(v, id, caps, L) {
    v.cams = [];
    if (!caps || !caps.length) return v.camBox.replaceChildren(el("p", { class: "muted small" }, t("cam_none", L)));
    const rows = caps.map((c) => {
      const label = t(CAM_CONTROLS.find((x) => x.id === c.id).key, L);
      if (c.kind === "mode") {
        const input = el("select", { onchange: () => dispatch({ type: "camSet", id, control: c.id, value: input.value }) },
          ...c.options.map((o) => el("option", { value: o }, t(`mode_${o}`, L))));
        v.cams.push({ c, set: (x) => { if (document.activeElement !== input) input.value = x; } });
        return el("label", { class: "ctl" }, el("span", {}, label), input);
      }
      const sl = slider({ ...c, fmt: (x) => String(Math.round(x * 100) / 100), commit: (value) => dispatch({ type: "camSet", id, control: c.id, value }) });
      sl.label.textContent = label;
      v.cams.push({ c, set: sl.set });
      return sl.row;
    });
    v.camBox.replaceChildren(...rows, el("div", { class: "rowr" },
      el("button", { class: "mini", onclick: () => dispatch({ type: "camReset", id }) }, t("cam_reset", L))));
  }

  const layoutBtns = LAYOUTS.map((Ly) => { // a picture of the layout with the views in use, then its name and key
    const pic = el("span", { class: "laypic" });
    const name = el("span", { class: "layname" });
    return { pic, name, key: "", btn: el("button", { class: "laybtn", onclick: () => dispatch({ type: "layout", id: Ly.id }) }, pic, name) };
  });
  const resSel = el("select", { onchange: (e) => dispatch({ type: "res", res: e.target.value }) },
    ...RESOLUTIONS.map((r) => el("option", { value: r }, r.replace("x", " × "))));
  const screenBtn = el("button", { class: "big", onclick: () => dispatch({ type: "screen", on: !getState().screenOn }) });
  const presentBtn = el("button", { onclick: () => dispatch({ type: "present", on: true }) });
  const fullBtn = el("button", { onclick: () => document.documentElement.requestFullscreen?.() });
  const poseBtn = el("button", { onclick: () => dispatch({ type: "pose", on: !getState().poseOn }) });
  const detBtns = DETECTORS.map((D) => el("button", { onclick: () => dispatch({ type: "detector", id: D.id }) }));
  const detNote = el("p", { class: "muted small" });
  const handsBtn = el("button", { onclick: () => dispatch({ type: "hands", on: !getState().handsOn }) });
  const conf = slider({ min: 0.2, max: 0.8, step: 0.05, fmt: (v) => v.toFixed(2),
    preview: (value) => dispatch({ type: "poseConf", value, preview: true }),
    commit: (value) => dispatch({ type: "poseConf", value }) });
  const poseInfo = el("p", { class: "muted small" });
  const handInfo = el("p", { class: "muted small" });
  const palBtns = PALETTES.map((P) => {
    const sw = (c) => el("i", { class: "sw", style: `background:${c};box-shadow:0 0 0 2px ${P.outline}` }); // swatch from the registry
    const name = el("span");
    return { name, btn: el("button", { class: "pal", onclick: () => dispatch({ type: "palette", id: P.id }) }, sw(P.left), sw(P.right), name) };
  });

  const picker = buildJointPicker({ dispatch, getState }); // joint angles: choose joints on drawings
  const pair = buildPhonePair({ dispatch, getState, onAnswer: api.onPairAnswer, onCancel: api.onPairCancel, onRetry: api.onPhone,
    getScanStream: api.getScanStream, canScan: api.canScan }); // connecting a phone to a view

  // ---- microphone ----
  const micAllow = el("button", { onclick: api.onAllowMic });
  const micSel = el("select", { class: "micsel", onchange: (e) => dispatch({ type: "mic", id: e.target.value || null }) });
  const micSt = el("span", { class: "st micst" });
  const micMeter = meter(api.getMic);

  // ---- photos and video (capture-box.js), the folder, the log ----
  const capture = buildCaptureBox({ dispatch, getState, onSnapViews: api.onSnapViews, onSnapScreen: api.onSnapScreen, onRecord: api.onRecord,
    stageAspect: api.stageAspect, viewAspects: api.viewAspects, canRecord: api.canRecord, canSave: api.canSave, recWhat, clock });
  const memBox = buildMemoryBox({ dispatch, getState, onMemory: api.onMemory, onGesture: api.onGesture, onMemSave: api.onMemSave, memInfo: api.memInfo,
    gestureNow: api.gestureNow, label });
  const folderInfo = el("p", { class: "muted small" });
  const logBtn = el("button", { onclick: api.onExportLog });
  const sourceLink = el("a", { class: "small", href: APP.source, target: "_blank", rel: "noopener" });
  const buildLine = el("p", { class: "muted small build" });

  root.append(el("aside", { class: "side" },
    el("header", { class: "brand" }, el("img", { class: "logo", src: "logo.svg", alt: APP.name }), txt("tagline", "p", { class: "tagline" })),
    el("div", { class: "topbar" }, hideBtn, langBtn),
    section("src", [], allowBtn, found, el("div", { class: "slots" }, ...views.map((v) => v.card)),
      el("label", { class: "ctl inline" }, txt("resolution"), resSel)),
    section("layout", ["hint_click"], el("div", { class: "lays" }, ...layoutBtns.map((x) => x.btn)), screenBtn,
      el("div", { class: "row2" }, presentBtn, fullBtn)),
    section("capture", ["rec_clean", "pose_note", "folder_hint"], capture.el, folderInfo, logBtn),
    section("mem", ["mem_note", "mem_note2"], memBox.el),
    section("mic", ["mic_note"], micAllow, micSel, micSt, micMeter.row),
    section("pose", [], el("div", { class: "row2" }, poseBtn, handsBtn),
      ...label("det_head", [], detNote), el("div", { class: "seg" }, ...detBtns),
      ...label("pal_head", ["pal_note"]), el("div", { class: "seg pals" }, ...palBtns.map((x) => x.btn)),
      ...label("conf", ["conf_note"]), conf.row, poseInfo, handInfo),
    section("angles", [], picker.el),
    el("details", { class: "guide" }, txt("zg_head", "summary"), el("ol", {}, ...SHARE_GUIDE.map((k) => txt(k, "li")))),
    el("details", { class: "guide" }, txt("keys_head", "summary"), txt("keys", "p", { class: "muted small" })),
    el("footer", { class: "foot" }, txt("privacy", "p", { class: "muted small" }), sourceLink, buildLine)),
  railBtn); // railBtn floats over the stage while the menu is hidden

  let optionsKey = "";
  let micOptionsKey = "";
  function update(s) {
    const L = s.lang;
    const names = allNames(s);
    const hasNames = s.devices.some((d) => d.label);
    document.documentElement.lang = L;
    document.body.classList.toggle("side-closed", !s.sideOpen);
    document.body.classList.toggle("presenting", s.presenting);
    for (const [key, els] of Object.entries(T)) els.forEach((e) => { e.textContent = t(key, L); });

    railBtn.title = t("menu_show", L);
    langBtn.textContent = t("lang", L);
    hideBtn.textContent = t("menu_hide", L);
    allowBtn.textContent = t("allow", L);
    allowBtn.hidden = hasNames;
    found.textContent = s.permError ? `${t("error", L)}: ${s.permError}` : hasNames ? t("found", L, { n: s.devices.length }) : t("need_permission", L);

    const shareIds = Object.keys(s.extras);
    // A camera chosen for a view but not plugged in has its own entry, shown as chosen: the list must not say "(not used)"
    // while the view still holds it, or choosing "(not used)" changes nothing (9/12/2026: «again, sao 1 camera mà vẫn 2 ô?»).
    const goneIds = [...new Set(s.slots.filter((id) => id && !present(s, id)))];
    const goneName = (id) => (seenNow(s, id) ? t("opt_gone", L, { name: s.seen[id] || t("cam_word", L) }) : t("opt_remembered", L));
    const key = L + "|" + s.devices.map((d) => d.id + ":" + d.label).join("|") + "|" + shareIds.join("|") + "|" + goneIds.map(goneName).join("|");
    if (key !== optionsKey) {
      optionsKey = key;
      views.forEach((v) => v.sel.replaceChildren(el("option", { value: "" }, t("none", L)),
        ...[...s.devices.map((d) => d.id), ...shareIds].map((id) => el("option", { value: id }, names[id])),
        ...goneIds.map((id) => el("option", { value: id }, goneName(id))),
        el("option", { value: SHARE_PICK }, t("share_pick", L)), el("option", { value: PHONE_PICK }, t("phone_pick", L))));
    }
    if (s.pairing && pair.el.parentElement !== views[s.pairing.i].pairHolder) views[s.pairing.i].pairHolder.append(pair.el);
    pair.update(s);
    views.forEach((v, i) => {
      const id = s.slots[i];
      const [text, cls] = statusText(s, id, L);
      const plugged = present(s, id);
      v.name.textContent = `${t("slot", L)} ${i + 1}`;
      v.st.textContent = text;
      v.st.className = "st " + cls;
      v.retry.hidden = !(plugged && s.status[id]?.state === "error");
      v.retry.textContent = t("retry", L);
      if (v.sel.value !== (id || "")) v.sel.value = id || "";
      v.mir.checked = s.mirror[i];
      v.mirLabel.hidden = isShare(id) || !plugged;
      v.mirNote.hidden = !isShare(id);
      v.adj.hidden = !plugged;
      v.share.textContent = t(isShare(id) ? "share_stop_short" : "share_short", L);
      v.share.title = isShare(id) ? "" : t("share_how", L);
      v.filters.forEach((x) => { x.label.textContent = t(x.f.key, L); x.set(s.adjust[i][x.f.id]); });
      v.reset.textContent = t("f_reset", L);
      const caps = id && !isShare(id) ? s.caps[id] : null;
      const camKey = L + "|" + (id || "") + "|" + JSON.stringify((caps || []).map((c) => [c.id, c.kind, c.min, c.max, c.step, c.options]));
      if (camKey !== v.camKey) { v.camKey = camKey; buildCam(v, id, caps, L); }
      v.cams.forEach(({ c, set }) => {
        const cur = (caps || []).find((x) => x.id === c.id);
        if (cur && cur.value !== undefined) set(cur.value);
      });
    });

    const act = activeSlots(s);
    const shown = act.length >= 2 ? act : [0, 1, 2]; // fewer than two views: show the layout's shape with three
    const aspect = Math.round(api.stageAspect() * 10) / 10;
    const aspects = api.viewAspects();
    const shapes = shown.map((i) => (aspects[i] || 0).toFixed(2)).join(",");
    LAYOUTS.forEach((Ly, k) => {
      const B = layoutBtns[k];
      const key = [shown.join(","), effectiveFocus(s), aspect, shapes].join("|");
      if (key !== B.key) { B.key = key; B.pic.replaceChildren(layoutMini(Ly.id, shown, act.includes(effectiveFocus(s)) ? effectiveFocus(s) : shown[0], aspect, aspects)); }
      B.name.textContent = `${t(Ly.key, L)} · ${Ly.hotkey.toUpperCase()}`;
      B.btn.classList.toggle("on", s.layout === Ly.id);
    });
    resSel.value = s.res;
    screenBtn.textContent = t(s.screenOn ? "screen_on" : "screen_off", L);
    screenBtn.classList.toggle("off", !s.screenOn);
    presentBtn.textContent = `${t("present", L)} (P)`;
    fullBtn.textContent = t("fullscreen", L);
    const poseLoading = s.poseOn && s.pose.state === "loading"; // a second click while loading would just turn it off
    poseBtn.textContent = t(poseLoading ? "pose_loading_btn" : s.poseOn ? "pose_off" : "pose_on", L);
    poseBtn.disabled = poseLoading;
    poseBtn.classList.toggle("on", s.poseOn);
    DETECTORS.forEach((D, k) => {
      detBtns[k].textContent = t(D.key, L);
      detBtns[k].classList.toggle("on", s.detector === D.id);
    });
    detNote.textContent = t(`det_note_${s.detector}`, L);
    const handsLoading = s.handsOn && s.detector === "yolo" && s.handStatus.state === "loading";
    handsBtn.textContent = t(handsLoading ? "hands_loading_btn" : s.handsOn ? "hands_off" : "hands_on", L);
    handsBtn.disabled = handsLoading;
    handsBtn.classList.toggle("on", s.handsOn);
    conf.label.hidden = true; // its words are the label above the slider (with the ⓘ)
    conf.set(s.poseMinConf);
    poseInfo.textContent = poseText(s, L);
    handInfo.textContent = handText(s, L);
    picker.update(s);
    palBtns.forEach((x, k) => {
      x.name.textContent = t(PALETTES[k].key, L);
      x.btn.classList.toggle("on", s.palette === PALETTES[k].id);
    });

    // microphone: before permission Chrome gives no list, so the button asks first
    const mics = micNames(s);
    const hasMics = s.mics.some((m) => m.label);
    micAllow.hidden = hasMics;
    micAllow.textContent = t("mic_allow", L);
    micSel.hidden = !hasMics;
    const micKey = L + "|" + s.mics.map((m) => m.id + ":" + m.label).join("|");
    if (micKey !== micOptionsKey) {
      micOptionsKey = micKey;
      micSel.replaceChildren(el("option", { value: "" }, t("mic_none", L)), ...s.mics.map((m) => el("option", { value: m.id }, mics[m.id])));
    }
    const micPicked = s.mic && s.mics.some((m) => m.id === s.mic) ? s.mic : "";
    if (micSel.value !== micPicked) micSel.value = micPicked;
    micSel.disabled = !!s.rec; // a new microphone mid-recording would end the sound file
    const [mt, mc] = s.mic && !micPicked && hasMics ? [t("mic_missing", L), "error"] : micText(s, L);
    micSt.textContent = mt;
    micSt.className = "st micst " + mc;
    micMeter.run(s.micStatus.state === "live");

    capture.update(s);
    memBox.update(s);
    groups.forEach((g) => { // folded sections
      const closed = s.secClosed.includes(g.id);
      g.bodyEl.hidden = closed;
      g.sec.classList.toggle("closed", closed);
      g.title.setAttribute("aria-expanded", String(!closed));
      if (g.btn) g.btn.hidden = closed;
    });
    folderInfo.textContent = s.folderName ? t("folder_now", L, { name: s.folderName }) : t("folder_none", L);
    logBtn.textContent = t("export_log", L, { n: s.log.length });
    sourceLink.textContent = t("source", L, { license: APP.license, url: APP.source.replace("https://", "") });
    buildLine.textContent = BUILD ? t("build", L, { id: BUILD }) : t("build_unknown", L);
  }

  setInterval(() => { const s = getState(); if (s.rec || s.memOn || s.gestureOn) update(s); }, 1000); // recording clock; memory; the gesture's "now"
  return { update };
}
