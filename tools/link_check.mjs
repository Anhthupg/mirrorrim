#!/usr/bin/env node
// Checks js/link-code.js both ways, in Node (no browser): a description → code → the same values back; a rebuilt
// description carries exactly those values; bad, cut or other-version codes are refused with a reason.
// (The real connection, Chrome to Chrome, is tried by tools/phones_smoke.mjs.)
//   node tools/link_check.mjs     → ĐẠT / TRƯỢT, exit code 1 if any fails
import { pack, unpack, rebuild, PROTO } from "../js/link-code.js";

const results = [];
const check = (name, ok) => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}`); };
const throws = (fn, msg) => { try { fn(); return false; } catch (e) { return e.message === msg; } };
const FP = Array.from({ length: 32 }, (_, k) => ((k * 37 + 11) & 255).toString(16).toUpperCase().padStart(2, "0")).join(":");
// a data-channel offer as Chrome writes it (values made up)
const offer = ["v=0", "o=- 4611731400430051336 2 IN IP4 127.0.0.1", "s=-", "t=0 0", "a=group:BUNDLE 0", "a=extmap-allow-mixed",
  "a=msid-semantic: WMS", "m=application 9 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 0.0.0.0",
  "a=candidate:3442447574 1 udp 2122260223 192.168.1.23 61001 typ host generation 0 network-id 1 network-cost 10",
  "a=candidate:2201216310 1 udp 2122194687 4b1c2d3e-aaaa-bbbb-cccc-0123456789ab.local 61002 typ host generation 0 network-id 2",
  "a=candidate:1111111111 1 udp 2122129151 fd00::1:2 61003 typ host generation 0 network-id 3",
  "a=candidate:4242424242 1 tcp 1518280447 192.168.1.23 9 typ host tcptype active generation 0 network-id 1",
  "a=ice-ufrag:Ab+/", "a=ice-pwd:0123456789abcdefABCD+/xy", "a=ice-options:trickle", `a=fingerprint:sha-256 ${FP}`,
  "a=setup:actpass", "a=mid:0", "a=sctp-port:5000", "a=max-message-size:262144", ""].join("\r\n");

const code = pack(offer, { kind: "offer", tag: "", view: 3 });
check(`mã ngắn (${code.length} ký tự, vừa một mã QR nhỏ)`, code.length < 260 && code.startsWith(PROTO + "~o~"));
const u = unpack(`https://anhthuphan.com/mirrorrim/phone.html#${code}`);
check("mở lại đúng ufrag / pwd (cả ký tự + và /)", u.ufrag === "Ab+/" && u.pwd === "0123456789abcdefABCD+/xy");
check("mở lại đúng vân tay khoá (32 byte)", u.fingerprint === FP);
check("chỉ địa chỉ UDP host: IPv4, .local, IPv6 (bỏ TCP)", u.cands.length === 3 && u.cands[1].addr.endsWith(".local") && u.cands[2].addr === "fd00::1:2" && u.cands[2].port === 61003);
check("vai, mid, góc", u.setup === "actpass" && u.mid === "0" && u.view === 3 && u.kind === "offer");
const sdp = rebuild(u);
check("mô tả dựng lại mang đúng các giá trị", sdp.includes("a=ice-ufrag:Ab+/") && sdp.includes(`a=fingerprint:sha-256 ${FP}`)
  && sdp.includes("a=setup:actpass") && sdp.includes("fd00::1:2 61003 typ host") && sdp.includes("webrtc-datachannel"));
check("dựng lại rồi gói lại → cùng mã", pack(sdp, { kind: "offer", tag: "", view: 3 }) === code);
const ans = pack(offer.replace("a=setup:actpass", "a=setup:active"), { kind: "answer", tag: "Ab+/" });
const ua = unpack(ans);
check("mã trả lời mang tag của lời mời", ua.kind === "answer" && ua.tag === "Ab+/" && ua.setup === "active" && ua.view === null);
check("mã bị cắt → từ chối (link_code)", throws(() => unpack(code.slice(0, 40)), "link_code"));
check("vân tay hỏng → từ chối", throws(() => unpack(code.replace(/~([A-Za-z0-9_-]{43})~/, "~abc~")), "link_code"));
check("mã của phiên bản khác → link_version", throws(() => unpack(code.replace(/^M1/, "M9")), "link_version"));
check("chữ bất kỳ → link_code", throws(() => unpack("xin chào"), "link_code"));
check("mô tả thiếu địa chỉ → link_sdp", throws(() => pack(offer.replace(/^a=candidate:.*udp.*\r\n/gm, ""), { kind: "offer" }), "link_sdp"));
process.exit(results.every(Boolean) ? 0 : 1);
