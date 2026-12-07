// The phone's page (phone.html): this phone's camera becomes one view of MirrorriM on a computer, over the same
// Wi-Fi, straight from device to device (WebRTC), with no server in between.
//   1. the computer's code (link-code.js), from the address the phone scanned
//   2. camera on → this page answers with its own code, shown as a QR code (and "Copy code")
//   3. the computer reads it and connects: a data channel first, then the video is added over that channel with the
//      browsers' own full descriptions (H.264 when both can: the phone's hardware encoder, less heat)
//   4. live: what is ACTUALLY sent (size, frames per second, from the browser's own counters) is shown here
// One state object for this page, one writer (set); render() only changes texts, classes and hidden flags.
import { el } from "./dom.js";
import { t } from "./strings.js";
import { APP, BUILD } from "./brand.js";
import { pack, unpack, rebuild, gathered } from "./link-code.js";
import { qrCanvas } from "./qr.js";

// Picture sizes the phone can send (registry). kbps = the most the sender may use; the browser lowers it by itself
// when the Wi-Fi is busy (the computer logs what actually arrives).
const QUALITY = [
  { id: "720", w: 1280, h: 720, kbps: 4000, key: "ph_q_720" },
  { id: "1080", w: 1920, h: 1080, kbps: 8000, key: "ph_q_1080" },
];

let st = {
  lang: (navigator.language || "").toLowerCase().startsWith("vi") ? "vi" : "en",
  step: "nocode", // nocode | ready | answer | link | live | stopped | lost | error
  offer: null, // the computer's code, unpacked
  view: null,
  cams: [], // [{id, label}] after the camera is allowed
  cam: null,
  quality: "720",
  code: "", // this phone's answer code
  renewed: false, // the code was made again (the computer had not read the first in time)
  copied: false,
  preview: true,
  sent: null, // {w, h, fps} from the sender's own counters
  err: "", // words of the last error
};
const set = (patch) => { st = { ...st, ...patch }; render(); };

let stream = null;
let pc = null;
let dc = null;
let sender = null;
let wake = null;
let statsTimer = null;

// ---- reading the computer's code ----
function readCode() {
  let code = null;
  try { code = sessionStorage.getItem("mirrorrim.link"); } catch { /* private mode */ }
  code ||= location.hash.length > 1 ? location.hash.slice(1) : null;
  if (!code) return set({ step: "nocode" });
  try {
    const offer = unpack(decodeURIComponent(code));
    if (offer.kind !== "offer") throw new Error("link_code");
    set({ step: "ready", offer, view: offer.view });
  } catch (e) {
    set({ step: "error", err: why(e) });
  }
}

const why = (e) => {
  const k = `err_${e.message || e.name}`;
  return t(k, st.lang) !== k ? t(k, st.lang) : e.message || e.name || String(e);
};

// ---- camera ----
async function openCamera(deviceId = null) {
  const q = QUALITY.find((x) => x.id === st.quality);
  const s = await navigator.mediaDevices.getUserMedia({
    video: { ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "environment" } }),
      width: { ideal: q.w }, height: { ideal: q.h }, frameRate: { ideal: 30 } },
    audio: false,
  });
  const track = s.getVideoTracks()[0];
  track.contentHint = "motion"; // movement matters more than fine detail: keep the frame rate when the Wi-Fi is busy
  const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput" && d.deviceId)
    .map((d, k) => ({ id: d.deviceId, label: d.label || `${t("ph_cam", st.lang)} ${k + 1}` }));
  return { s, track, cams, cam: track.getSettings().deviceId || null };
}

async function onCameraOn() {
  try {
    const r = await openCamera();
    stream = r.s;
    video.srcObject = stream;
    set({ cams: r.cams, cam: r.cam, err: "" });
    await answer();
  } catch (e) {
    set({ err: t("ph_err_cam", st.lang, { name: e.name || e.message }) });
  }
}

// Another camera or size while connected: the new picture replaces the old one in the same connection.
async function switchCamera(deviceId) {
  if (!stream) return set({ cam: deviceId });
  try {
    const r = await openCamera(deviceId);
    if (sender) await sender.replaceTrack(r.track);
    stream.getTracks().forEach((tr) => tr.stop());
    stream = r.s;
    video.srcObject = stream;
    set({ cams: r.cams, cam: r.cam, err: "" });
    if (sender) await limits();
    tell();
  } catch (e) {
    set({ err: t("ph_err_cam", st.lang, { name: e.name || e.message }) });
  }
}

// ---- connection ----
// This phone's answer, as a code. The phone does NOT try to reach the computer: it is given the computer's password
// and key but not its addresses, so it only waits, as long as it takes, and the computer (once it has read the code)
// calls the phone at the addresses in that code. Why (6/12/2026, the first try on a real iPhone): when the phone tried
// first and the computer had not read the code yet, the phone gave up after a while and said "lost", and its tries
// spoiled the computer's waiting connection, so even a fresh code failed. Measured headless: the code read after
// 100 s still connects at once.
// Should a browser give up anyway, a fresh answer to the SAME computer code is made and shown instead; an attempt that
// fails within seconds of being shown means the browser or the network blocks direct connections, said in words.
async function answer(renewed = false) {
  const mine = new RTCPeerConnection({ iceServers: [] }); // same network only: no outside server is asked for anything
  pc = mine;
  dc = null;
  mine.ondatachannel = (e) => {
    if (pc !== mine) return;
    dc = e.channel;
    dc.onopen = onOpen;
    dc.onmessage = (m) => onMessage(JSON.parse(m.data));
    dc.onclose = () => { if (pc === mine && st.step !== "stopped") lost(); };
  };
  mine.onconnectionstatechange = () => {
    if (pc !== mine) return;
    const s = mine.connectionState;
    if (s === "connected" && st.step === "answer") set({ step: "link" });
    if (s !== "failed" || st.step === "stopped") return;
    if (dc?.readyState === "open") return lost(); // it was connected: really lost
    if (Date.now() - (mine.shownAt ?? Date.now()) < 5000) { // gave up at once: blocked, not just unread
      close();
      return set({ step: "error", err: t("ph_err_net", st.lang) });
    }
    try { mine.close(); } catch { /* closed */ }
    answer(true);
  };
  await mine.setRemoteDescription({ type: "offer", sdp: rebuild({ ...st.offer, cands: [] }) }); // no addresses: wait to be called
  await mine.setLocalDescription(await mine.createAnswer());
  await gathered(mine);
  if (pc !== mine) return;
  mine.shownAt = Date.now();
  set({ step: "answer", code: pack(mine.localDescription.sdp, { kind: "answer", tag: st.offer.ufrag }), renewed, copied: false });
}

let making = false;
async function onOpen() {
  set({ step: "link" });
  pc.onnegotiationneeded = async () => { // the video is offered over the data channel, with the full description
    if (making) return;
    making = true;
    try {
      await pc.setLocalDescription(await pc.createOffer());
      dc.send(JSON.stringify({ t: "sdp", sdp: pc.localDescription }));
    } finally {
      making = false;
    }
  };
  dc.send(JSON.stringify({ t: "hello", ua: navigator.userAgent, build: BUILD })); // the computer checks it runs the same build
  sender = pc.addTrack(stream.getVideoTracks()[0], stream);
  await limits();
  tell();
  keepAwake();
}

// The most the sender may use, and what to give up first when the Wi-Fi is busy: sharpness, not frames.
async function limits() {
  const q = QUALITY.find((x) => x.id === st.quality);
  try {
    const p = sender.getParameters();
    p.encodings = p.encodings?.length ? p.encodings : [{}];
    p.encodings[0].maxBitrate = q.kbps * 1000;
    p.encodings[0].maxFramerate = 30;
    p.degradationPreference = "maintain-framerate";
    await sender.setParameters(p);
  } catch { /* a browser that refuses keeps its own defaults; the computer logs what arrives */ }
}

// What this camera is, for the computer's log (its own name for it and what it gives).
function tell() {
  if (dc?.readyState !== "open" || !stream) return;
  const s = stream.getVideoTracks()[0].getSettings();
  const cam = st.cams.find((c) => c.id === st.cam);
  dc.send(JSON.stringify({ t: "cam", label: cam?.label || "", w: s.width, h: s.height, fps: s.frameRate ? Math.round(s.frameRate) : null,
    facing: s.facingMode || null }));
}

async function onMessage(m) {
  if (m.t === "sdp" && m.sdp?.type === "answer") {
    await pc.setRemoteDescription(m.sdp);
    set({ step: "live" });
    watchSent();
  } else if (m.t === "ping") {
    dc.send(JSON.stringify({ t: "pong", a: m.a, b: Math.round(performance.now()) }));
  } else if (m.t === "view") {
    set({ view: m.n });
  } else if (m.t === "bye") {
    stop(false);
  }
}

// What is really sent, once a second, from the browser's own counters (not what was asked for).
function watchSent() {
  clearInterval(statsTimer);
  statsTimer = setInterval(async () => {
    if (!pc) return;
    const out = [...(await pc.getStats()).values()].find((x) => x.type === "outbound-rtp" && x.kind === "video");
    if (out) set({ sent: { w: out.frameWidth ?? "?", h: out.frameHeight ?? "?", fps: out.framesPerSecond != null ? Math.round(out.framesPerSecond) : "?" } });
  }, 1000);
}

async function keepAwake() {
  try { wake = await navigator.wakeLock?.request("screen"); } catch { /* not offered: the note asks to keep the screen on */ }
}
// The screen lock is given back when the page is hidden; asked for again when it comes back.
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && pc && (!wake || wake.released)) keepAwake(); });

function close() {
  clearInterval(statsTimer);
  try { pc?.close(); } catch { /* closed */ }
  pc = null;
  dc = null;
  sender = null;
  stream?.getTracks().forEach((tr) => tr.stop());
  stream = null;
  video.srcObject = null;
  wake?.release().catch(() => {});
  wake = null;
}
function stop(tellComputer = true) {
  if (tellComputer && dc?.readyState === "open") dc.send(JSON.stringify({ t: "bye" }));
  close();
  set({ step: "stopped", sent: null });
}
function lost() {
  close();
  set({ step: "lost", sent: null });
}

async function copyCode() {
  try {
    await navigator.clipboard.writeText(st.code);
    set({ copied: true });
  } catch {
    codeText.focus(); // the code stays selectable for a manual copy
  }
}

// ---- page (built once) ----
const L = () => st.lang;
const langBtn = el("button", { class: "lang", onclick: () => set({ lang: st.lang === "vi" ? "en" : "vi" }) });
const title = el("h1");
const forView = el("p", { class: "for" });
const msg = el("p", { class: "msg" });
const errLine = el("p", { class: "err" });
const camLabel = el("span");
const camSel = el("select", { onchange: () => switchCamera(camSel.value) });
const qLabel = el("span");
const qSel = el("select", { onchange: () => { set({ quality: qSel.value }); if (stream) switchCamera(st.cam); } });
const onBtn = el("button", { class: "primary", onclick: onCameraOn });
const video = el("video", { autoplay: "", playsinline: "" });
video.muted = true;
const qrBox = el("div", { class: "qrbox" });
const showText = el("p");
const copyBtn = el("button", { class: "primary", onclick: copyCode });
const codeText = el("textarea", { class: "code", readonly: "", rows: "3", spellcheck: "false" });
const copiedText = el("p", { class: "small" });
const liveText = el("p", { class: "live" });
const keepText = el("p", { class: "small" });
const prevBox = el("input", { type: "checkbox", onchange: () => set({ preview: prevBox.checked }) });
const prevLabel = el("span");
const stopBtn = el("button", { onclick: () => stop(true) });
const buildLine = el("p", { class: "small build" });

const setup = el("div", { class: "setup" },
  el("label", { class: "row" }, camLabel, camSel), el("label", { class: "row" }, qLabel, qSel), onBtn);
const codeArea = el("div", { class: "codearea" }, showText, qrBox, copyBtn, copiedText, codeText);
const liveArea = el("div", { class: "livearea" }, liveText, keepText, el("label", { class: "row" }, prevBox, prevLabel), stopBtn);
document.getElementById("phone").append(
  el("header", {}, el("img", { class: "logo", src: "logo.svg", alt: APP.name }), langBtn),
  title, forView, msg, errLine, codeArea, setup, el("div", { class: "picture" }, video), liveArea, buildLine); // the code first: it is what is held up

let qrFor = "";
function render() {
  const lang = L();
  document.documentElement.lang = lang;
  langBtn.textContent = t("lang", lang);
  title.textContent = t("ph_title", lang);
  buildLine.textContent = BUILD ? t("build", lang, { id: BUILD }) : t("build_unknown", lang);
  forView.textContent = st.view ? t("ph_for_view", lang, { n: st.view }) : "";
  forView.hidden = !st.view || ["nocode", "error"].includes(st.step);
  msg.textContent = st.step === "nocode" ? t("ph_nocode", lang) : st.step === "link" ? t("ph_waiting", lang)
    : st.step === "answer" ? t(st.renewed ? "ph_new_code" : "ph_wait_read", lang)
    : st.step === "stopped" ? t("ph_stopped", lang) : st.step === "lost" ? t("ph_lost", lang) : "";
  msg.hidden = !msg.textContent;
  errLine.textContent = st.step === "error" || st.err ? t("ph_err", lang, { why: st.err }) : "";
  errLine.hidden = !errLine.textContent;

  setup.hidden = !["ready", "answer", "link", "live"].includes(st.step);
  camLabel.textContent = t("ph_cam", lang);
  const camKey = st.cams.map((c) => c.id + c.label).join("|");
  if (camSel.dataset.key !== camKey) {
    camSel.dataset.key = camKey;
    camSel.replaceChildren(...st.cams.map((c) => el("option", { value: c.id }, c.label)));
  }
  camSel.value = st.cam || "";
  camSel.parentElement.hidden = !st.cams.length;
  qLabel.textContent = t("ph_quality", lang);
  if (qSel.options.length !== QUALITY.length || qSel.dataset.lang !== lang) {
    qSel.dataset.lang = lang;
    qSel.replaceChildren(...QUALITY.map((q) => el("option", { value: q.id }, t(q.key, lang))));
  }
  qSel.value = st.quality;
  onBtn.textContent = t("ph_on", lang);
  onBtn.hidden = st.step !== "ready";

  video.parentElement.hidden = !stream || !st.preview || !["link", "live"].includes(st.step); // while the code shows, the code is the screen

  codeArea.hidden = st.step !== "answer";
  showText.textContent = t("ph_show", lang);
  if (st.code && qrFor !== st.code) {
    qrFor = st.code;
    qrBox.replaceChildren(qrCanvas(st.code, Math.min(360, window.innerWidth - 32)));
  }
  copyBtn.textContent = t("ph_copy", lang);
  copiedText.textContent = st.copied ? t("ph_copied", lang) : "";
  codeText.value = st.code;

  liveArea.hidden = !["link", "live"].includes(st.step);
  liveText.textContent = st.step === "live" && st.sent ? t("ph_live", lang, { n: st.view ?? "?", ...st.sent }) : "";
  keepText.textContent = t("ph_keep", lang);
  prevBox.checked = st.preview;
  prevLabel.textContent = t("ph_preview", lang);
  stopBtn.textContent = t("ph_stop", lang);
}

render();
readCode();
