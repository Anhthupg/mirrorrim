// The short "link codes" that connect a phone to this app with no server in between (pure; checked by
// tools/link_check.mjs). Two browsers on the same Wi-Fi can talk directly (WebRTC) once each knows the other's
// address, a password and a key fingerprint. Those few values are all a code carries:
//   computer → phone: in the QR code the phone scans (the phone page's address + "#" + code)
//   phone → computer: in the QR code the computer's camera reads (or copied and pasted)
// The phone uses the computer's password and key but not its addresses: it waits to be called (phone.js says why).
// The first connection is a DATA CHANNEL only, because its description is short and the same in every browser, so it
// can be rebuilt from these values safely (rebuild()). The video is added afterwards over that channel, with the full
// descriptions the browsers make themselves (phone-link.js, phone.js): no video description is ever rebuilt.
//
// Code: "M1~o|a~ufrag~pwd~fingerprint~setup~mid~candidates~tag~view"
//   o = offer (from the computer) / a = answer (from the phone); fingerprint = SHA-256, base64url;
//   setup: a(ctpass) / c (active) / p(assive); candidates = "address/port,…" (UDP, host; IPv4, IPv6 or a .local name);
//   tag = the offer's ufrag, repeated in the answer, so an answer goes to the pairing it belongs to;
//   view = the view number the phone will be shown in (offer only).
export const PROTO = "M1";
const SETUP = { actpass: "a", active: "c", passive: "p" };
const SETUP_BACK = Object.fromEntries(Object.entries(SETUP).map(([k, v]) => [v, k]));
const MAX_CANDS = 6;

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

// A session description (data channel only, ICE gathering complete) → code. Throws Error("link_sdp") if a value is missing.
export function pack(sdp, { kind, tag = "", view = "" }) {
  const get = (re) => sdp.match(re)?.[1] ?? null;
  const ufrag = get(/^a=ice-ufrag:(\S+)/m);
  const pwd = get(/^a=ice-pwd:(\S+)/m);
  const fp = get(/^a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/m);
  const setup = get(/^a=setup:(\w+)/m);
  const mid = get(/^a=mid:(\S+)/m) ?? "0";
  const cands = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map((m) => `${m[1]}/${m[2]}`);
  if (!ufrag || !pwd || !fp || !SETUP[setup] || !cands.length || /[~,]/.test(ufrag + pwd + mid)) throw new Error("link_sdp");
  const fpBytes = fp.split(":").map((h) => parseInt(h, 16));
  if (fpBytes.length !== 32) throw new Error("link_sdp");
  return [PROTO, kind === "offer" ? "o" : "a", ufrag, pwd, b64url(fpBytes), SETUP[setup], mid, [...new Set(cands)].slice(0, MAX_CANDS).join(","), tag, view].join("~");
}

// code → {kind, ufrag, pwd, fingerprint, setup, mid, cands: [{addr, port}], tag, view}. Throws Error("link_code"),
// or Error("link_version") for a code from another version of the app.
export function unpack(code) {
  const f = String(code).trim().replace(/^.*#/, "").split("~"); // a whole address may be given: the code is after "#"
  if (f[0] !== PROTO) throw new Error(/^M\d+$/.test(f[0]) ? "link_version" : "link_code");
  if (f.length !== 10 || !["o", "a"].includes(f[1]) || !SETUP_BACK[f[5]]) throw new Error("link_code");
  let fpBytes;
  try { fpBytes = unb64url(f[4]); } catch { throw new Error("link_code"); }
  if (fpBytes.length !== 32 || !f[2] || !f[3]) throw new Error("link_code");
  const cands = f[7].split(",").filter(Boolean).map((c) => {
    const k = c.lastIndexOf("/");
    const port = Number(c.slice(k + 1));
    if (k < 1 || !(port > 0 && port < 65536)) throw new Error("link_code");
    return { addr: c.slice(0, k), port };
  });
  if (!cands.length) throw new Error("link_code");
  return {
    kind: f[1] === "o" ? "offer" : "answer",
    ufrag: f[2],
    pwd: f[3],
    fingerprint: [...fpBytes].map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(":"),
    setup: SETUP_BACK[f[5]],
    mid: f[6],
    cands,
    tag: f[8],
    view: f[9] ? Number(f[9]) : null,
  };
}

// The data-channel session description the other side made, rebuilt from its code (same values, standard lines).
export function rebuild(c) {
  return [
    "v=0",
    `o=- ${Date.now()} 2 IN IP4 127.0.0.1`,
    "s=-",
    "t=0 0",
    `a=group:BUNDLE ${c.mid}`,
    "a=msid-semantic: WMS",
    "m=application 9 UDP/DTLS/SCTP webrtc-datachannel",
    "c=IN IP4 0.0.0.0",
    ...c.cands.map((x, k) => `a=candidate:${k + 1} 1 udp ${2122260223 - k * 256} ${x.addr} ${x.port} typ host`),
    `a=ice-ufrag:${c.ufrag}`,
    `a=ice-pwd:${c.pwd}`,
    `a=fingerprint:sha-256 ${c.fingerprint}`,
    `a=setup:${c.setup}`,
    `a=mid:${c.mid}`,
    "a=sctp-port:5000",
    "a=max-message-size:262144",
    "",
  ].join("\r\n");
}

// Wait until the browser has found all its addresses (or give up after `ms`; what was found by then is used).
export function gathered(pc, ms = 3000) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((res) => {
    const done = () => { pc.removeEventListener("icegatheringstatechange", check); clearTimeout(timer); res(); };
    const check = () => { if (pc.iceGatheringState === "complete") done(); };
    const timer = setTimeout(done, ms);
    pc.addEventListener("icegatheringstatechange", check);
  });
}
