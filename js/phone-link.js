// Phones as cameras over Wi-Fi, computer side. No server: pairing by link codes (link-code.js) shown and read as QR
// codes; a data channel first, then the phone adds its video over that channel (phone.js). A phone whose picture
// arrives becomes a source (sources.js kind "phone", media.addExtra) in the view it was paired for, so the views,
// detection, recording and snapshots treat it like a camera. Once a second the connection's OWN counters (what
// arrives: size, frames per second, dropped frames, buffer delay, round trip) go to the view's status line and, while
// recording, to the links file (links-log.js): a phone's picture comes over a network and its quality is data.
// Owns the peer connections (not state: they cannot be serialized); reports through dispatch.
import * as media from "./media.js";
import { pack, unpack, rebuild, gathered } from "./link-code.js";
import { APP, BUILD } from "./brand.js";
import { ms } from "./clock.js";
import { t } from "./strings.js";
import { allNames } from "./names.js";

const TIMEOUT = 15000; // from the answer to an open channel; beyond that the network is very likely blocking it
let api = null; // {dispatch, getState, line}
let pairing = null; // {i, pc, dc, tag, answered, timer, ua, cam}
const links = new Map(); // source id → {id, n, pc, dc, timer, prev, ping, still}
let count = 0;

export function init(a) { api = a; }

// Where the phone page is: next to this page, or (when this copy runs from the computer's own disk, which a phone
// cannot reach or use: phones need https for the camera) the published one.
export function phonePage() {
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]", "::1"].includes(location.hostname);
  return { url: new URL("phone.html", local ? APP.site : location.href).href, local };
}

const say = (patch) => api.dispatch({ type: "pairing", pairing: patch });

// ---- pairing one view ----
export async function startPairing(i, scan = null) {
  cancelPairing();
  const pc = new RTCPeerConnection({ iceServers: [] }); // same network only: no outside server is asked for anything
  const dc = pc.createDataChannel("mirrorrim", { ordered: true });
  const P = { i, pc, dc, tag: null, answered: false, timer: null, ua: null, cam: null, hello: false, buildSaid: false };
  pairing = P;
  say({ i, step: "making", url: null, err: "", scan });
  dc.onopen = () => { if (pairing === P) { clearTimeout(P.timer); say({ i, step: "link", err: "" }); } };
  dc.onmessage = (m) => onMessage(P, JSON.parse(m.data));
  pc.ontrack = (e) => { if (pairing === P) arrived(P, e.track); };
  pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" && pairing === P) fail(P, "link_timeout"); };
  try {
    await pc.setLocalDescription(await pc.createOffer());
    await gathered(pc);
    if (pairing !== P) return;
    const code = pack(pc.localDescription.sdp, { kind: "offer", view: i + 1 });
    P.tag = unpack(code).ufrag;
    const page = phonePage();
    say({ i, step: "wait", url: `${page.url}#${code}`, local: page.local ? APP.site : null });
  } catch (e) {
    fail(P, e.message === "link_sdp" ? "link_sdp" : e.name || e.message);
  }
}

// The phone's code, read by the camera or pasted. The scanner keeps reading the same code: the first good one counts.
export async function acceptAnswer(text) {
  const P = pairing;
  if (!P || !P.tag || P.answered) return;
  let c;
  try {
    c = unpack(text);
  } catch (e) {
    return say({ i: P.i, err: e.message });
  }
  if (c.kind !== "answer") return say({ i: P.i, err: "link_code" }); // e.g. this computer's own code, seen in a mirror
  if (c.tag !== P.tag) return say({ i: P.i, err: "link_other" });
  P.answered = true;
  say({ i: P.i, step: "connecting", err: "" });
  try {
    await P.pc.setRemoteDescription({ type: "answer", sdp: rebuild(c) });
  } catch (e) {
    return fail(P, e.name || "link_code");
  }
  P.timer = setTimeout(() => { if (pairing === P && P.dc.readyState !== "open") fail(P, "link_timeout"); }, TIMEOUT);
}

export function cancelPairing() {
  const P = pairing;
  if (!P) return;
  pairing = null;
  clearTimeout(P.timer);
  try { P.pc.close(); } catch { /* closed */ }
  say(null);
}

function fail(P, err) {
  clearTimeout(P.timer);
  try { P.pc.close(); } catch { /* closed */ }
  if (pairing === P) {
    pairing = null;
    say({ i: P.i, step: "error", err, url: null });
  }
}

// ---- messages from a phone (paired or linked) ----
async function onMessage(P, m) {
  if (m.t === "sdp" && m.sdp?.type === "offer") { // the phone adds (or changes) its video: answer with H.264 first
    await P.pc.setRemoteDescription(m.sdp);
    const caps = RTCRtpReceiver.getCapabilities?.("video")?.codecs || [];
    const h264 = caps.filter((c) => /h264/i.test(c.mimeType));
    for (const tr of P.pc.getTransceivers()) {
      if (tr.receiver.track.kind !== "video" || !tr.setCodecPreferences || !h264.length) continue;
      try { tr.setCodecPreferences([...h264, ...caps.filter((c) => !/h264/i.test(c.mimeType))]); } catch { /* keep the browser's order */ }
    }
    await P.pc.setLocalDescription(await P.pc.createAnswer());
    P.dc.send(JSON.stringify({ t: "sdp", sdp: P.pc.localDescription }));
  } else if (m.t === "cam") { // which camera of the phone, as the phone names it, and what it gives
    P.cam = { label: m.label || "", w: m.w ?? null, h: m.h ?? null, fps: m.fps ?? null, facing: m.facing ?? null };
    if (P.id) api.dispatch({ type: "sourceInfo", id: P.id, info: { label: P.cam.label, camera: P.cam } });
  } else if (m.t === "hello") { // the phone's browser and the build its page runs (phones from before late 6/12/2026 send none)
    P.ua = String(m.ua || "").slice(0, 300);
    P.build = typeof m.build === "string" ? m.build.slice(0, 16) : null;
    P.hello = true;
    if (P.id) { // it came after the picture (the order of the two is not counted on): told now
      api.dispatch({ type: "sourceInfo", id: P.id, info: { browser: P.ua || null, build: P.build } });
      checkBuild(P);
    }
  } else if (m.t === "pong" && typeof m.a === "number") {
    const rtt = ms() - m.a;
    P.ping = rtt; // round trip of a message over the data channel, on this computer's clock
  } else if (m.t === "bye") {
    if (P.id) lost(P.id, "phone");
  }
}

// The phone's video track arrived: it becomes a source in the paired view.
function arrived(P, track) {
  pairing = null;
  clearTimeout(P.timer);
  count += 1;
  const id = `phone:${count}:${Date.now()}`;
  Object.assign(P, { id, n: count, prev: null, still: 0 });
  links.set(id, P);
  media.addExtra(id, new MediaStream([track]), () => close(id));
  api.dispatch({ type: "addSource", id, i: P.i, source: { kind: "phone", n: count, label: P.cam?.label || "", camera: P.cam, browser: P.ua || null, build: P.build ?? null } });
  if (P.hello) checkBuild(P);
  else setTimeout(() => { if (links.has(id) && !P.hello) checkBuild(P); }, 3000); // a page from before "hello" never sends one
  api.dispatch({ type: "status", id, status: { state: "opening" } });
  say(null);
  P.dc.send(JSON.stringify({ t: "view", n: P.i + 1 }));
  P.dc.onclose = () => { if (links.has(id)) lost(id, "lost"); };
  P.pc.onconnectionstatechange = () => { if (P.pc.connectionState === "failed" && links.has(id)) lost(id, "lost"); };
  track.addEventListener("ended", () => { if (links.has(id)) lost(id, "lost"); });
  P.timer = setInterval(() => tick(P), 1000);
}

// A phone that kept an older page (browsers keep pages a while) may not speak the same way: say so plainly, once.
function checkBuild(P) {
  if (P.buildSaid || !BUILD || P.build === BUILD) return;
  P.buildSaid = true;
  const L = api.getState().lang;
  api.dispatch({ type: "notice", text: t("phone_other_build", L, { n: P.i + 1, phone: P.build || t("build_none", L), mine: BUILD }) });
}

// No view shows this phone any more (media.reconcile): say goodbye and close.
function close(id) {
  const P = links.get(id);
  if (!P) return;
  links.delete(id);
  clearInterval(P.timer);
  try { if (P.dc.readyState === "open") P.dc.send(JSON.stringify({ t: "bye" })); } catch { /* gone */ }
  setTimeout(() => { try { P.pc.close(); } catch { /* closed */ } }, 200); // let the goodbye leave first
}

// The phone went away (disconnected, out of Wi-Fi, page closed): the view is freed and the log says when and why.
function lost(id, reason) {
  const P = links.get(id);
  if (!P) return;
  links.delete(id);
  clearInterval(P.timer);
  try { P.pc.close(); } catch { /* closed */ }
  const s = api.getState();
  const name = allNames(s)[id];
  media.dropExtra(id);
  api.dispatch({ type: "dropSource", id, reason });
  api.dispatch({ type: "notice", text: t(reason === "phone" ? "phone_bye" : "phone_lost", s.lang, { name }) });
}

// Once a second: the connection's own counters → the view's status line, and the links file while recording.
async function tick(P) {
  if (!links.has(P.id)) return;
  if (P.dc.readyState === "open") P.dc.send(JSON.stringify({ t: "ping", a: ms() }));
  let inb = null;
  let pair = null;
  let codec = null;
  const r = await P.pc.getStats();
  r.forEach((x) => {
    if (x.type === "inbound-rtp" && x.kind === "video") inb = x;
    if (x.type === "transport" && x.selectedCandidatePairId) pair = r.get(x.selectedCandidatePairId);
  });
  if (!inb) return;
  codec = r.get(inb.codecId)?.mimeType?.replace(/^video\//, "") || null;
  const p = P.prev;
  P.prev = inb;
  if (!p) return;
  const dt = (inb.timestamp - p.timestamp) / 1000 || 1;
  const d = (k) => (inb[k] ?? 0) - (p[k] ?? 0);
  const frames = d("framesDecoded");
  const fps = inb.framesPerSecond ?? Math.round(frames / dt);
  P.still = frames > 0 ? 0 : P.still + 1;
  const jb = d("jitterBufferEmittedCount") > 0 ? Math.round((d("jitterBufferDelay") / d("jitterBufferEmittedCount")) * 1000) : null;
  const kbps = Math.round((d("bytesReceived") * 8) / dt / 1000);
  const rtt = pair?.currentRoundTripTime != null ? Math.round(pair.currentRoundTripTime * 1000) : null;
  api.dispatch({ type: "status", id: P.id, status: inb.frameWidth
    ? { state: "live", w: inb.frameWidth, h: inb.frameHeight, fps: Math.round(fps), kbps, jb, rtt, still: P.still >= 2 }
    : { state: "opening" } });
  const view = api.getState().slots.indexOf(P.id) + 1;
  api.line({
    ms: ms(), view: view || null, phone: P.n, codec, w: inb.frameWidth ?? null, h: inb.frameHeight ?? null,
    fps: Math.round(fps * 10) / 10, frames, dropped: d("framesDropped"), freezes: inb.freezeCount ?? null,
    kbps, jitter_buffer_ms: jb, rtt_ms: rtt, ping_ms: P.ping ?? null,
  });
}
