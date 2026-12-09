#!/usr/bin/env node
// Checks js/webm-ring.js (the "last 90 seconds" memory's file keeper) on WebM files built here byte by byte, shaped
// like Chrome's MediaRecorder output (segment and clusters of unknown size, SimpleBlocks, 1 ms timecodes):
//   node tools/webm_ring_check.mjs [a real .webm to read too]
// What must hold: the same result whatever sizes the bytes arrive in (even one byte at a time); the kept part always
// begins with a key-frame cluster and covers the window; nothing older than needed is kept; cut() gives a file whose
// first cluster is at 0, whose first video frame is a key frame, and whose frames keep their spacing; cut(from) starts
// at the last key cluster at or before `from`; a sound-only file counts every cluster; cut() before any key frame
// gives nothing. Prints ĐẠT / TRƯỢT per check; exit 1 if any fails.
import { readFileSync } from "node:fs";
import { webmRing } from "../js/webm-ring.js";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${detail ? " · " + detail : ""}`); };

// ---- a tiny WebM writer ----
const idBytes = (id) => { const b = []; while (id) { b.unshift(id & 0xff); id = Math.floor(id / 256); } return b; };
const size = (n) => { // smallest vint for n
  for (let len = 1; len <= 8; len++) if (n < 2 ** (7 * len) - 1) {
    const b = []; let v = n;
    for (let i = 0; i < len; i++) { b.unshift(v & 0xff); v = Math.floor(v / 256); }
    b[0] |= 0x80 >> (len - 1);
    return b;
  }
  throw new Error("too big");
};
const uint = (v, n = 0) => { const b = []; do { b.unshift(v & 0xff); v = Math.floor(v / 256); } while (v); while (b.length < n) b.unshift(0); return b; };
const el = (id, data) => [...idBytes(id), ...size(data.length), ...data];
const UNKNOWN = [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];

// frames = [{t (ms), key, track}]; clusters start where clusterAt(frame) says. type: 1 video, 2 audio.
// groups: frames as BlockGroups (Block + BlockAdditions, ReferenceBlock when not a key frame), as Chrome writes a canvas.
function webm(frames, clusterAt, { tracks = [[1, 1]], knownSize = false, groups = false } = {}) {
  const out = [
    ...el(0x1a45dfa3, el(0x4282, [...Buffer.from("webm")])),
    0x18, 0x53, 0x80, 0x67, ...UNKNOWN,
    ...el(0x1549a966, el(0x2ad7b1, uint(1000000))),
    ...el(0x1654ae6b, tracks.flatMap(([num, type]) => el(0xae, [...el(0xd7, uint(num)), ...el(0x83, uint(type))]))),
  ];
  let cluster = null;
  const close = () => {
    if (!cluster) return;
    const body = [...el(0xe7, uint(cluster.tc, 2)), ...cluster.blocks];
    out.push(...(knownSize ? el(0x1f43b675, body) : [0x1f, 0x43, 0xb6, 0x75, ...UNKNOWN, ...body]));
  };
  frames.forEach((f, i) => {
    if (!cluster || clusterAt(f, i)) { close(); cluster = { tc: f.t, blocks: [] }; }
    const rel = f.t - cluster.tc;
    const payload = [0xaa, i & 0xff, (i >> 8) & 0xff, 0x55];
    const head = [0x80 | (f.track || 1), (rel >> 8) & 0xff, rel & 0xff];
    if (!groups) cluster.blocks.push(...el(0xa3, [...head, f.key ? 0x80 : 0x00, ...payload]));
    else cluster.blocks.push(...el(0xa0, [...el(0xa1, [...head, 0x00, ...payload]), ...el(0x75a1, el(0xa6, [...el(0xee, [1]), ...el(0xa5, [9, 9])])),
      ...(f.key ? [] : el(0xfb, [0x9c]))]));
  });
  close();
  return Uint8Array.from(out);
}

// ---- reading back what cut() gives (a second, independent walk) ----
function readBack(bytes) {
  const r = webmRing({ keepMs: Infinity });
  r.push(bytes);
  const blocks = [];
  let p = 0;
  const b = bytes;
  const vint = (q) => { let len = 1, mask = 0x80; while (!(b[q] & mask)) { len++; mask >>= 1; } let v = b[q] & (mask - 1); for (let i = 1; i < len; i++) v = v * 256 + b[q + i]; return { v, len, unknown: v === 2 ** (7 * len) - 1 }; };
  let tc = 0;
  const firstTcs = [];
  while (p < b.length) {
    let idLen = b[p] & 0x80 ? 1 : b[p] & 0x40 ? 2 : b[p] & 0x20 ? 3 : 4;
    let id = 0; for (let i = 0; i < idLen; i++) id = id * 256 + b[p + i];
    const s = vint(p + idLen);
    const hl = idLen + s.len;
    if (id === 0x18538067 || id === 0x1f43b675 || id === 0xa0) { p += hl; continue; } // enter segment, cluster, group
    if (id === 0xfb && blocks.length) blocks[blocks.length - 1].key = false; // a group's ReferenceBlock: not a key frame
    if (id === 0xe7) { tc = 0; for (let i = 0; i < s.v; i++) tc = tc * 256 + b[p + hl + i]; firstTcs.push(tc); }
    if (id === 0xa3 || id === 0xa1) {
      const tn = vint(p + hl);
      const rel = (b[p + hl + tn.len] << 24 >> 16) | b[p + hl + tn.len + 1];
      blocks.push({ t: tc + rel, key: id === 0xa1 ? true : !!(b[p + hl + tn.len + 2] & 0x80), track: tn.v, i: b[p + hl + tn.len + 4] | (b[p + hl + tn.len + 5] << 8) });
    }
    p += hl + s.v;
  }
  return { blocks, firstTcs };
}

const feedAll = (ring, bytes, sizes) => { let p = 0, k = 0; while (p < bytes.length) { const n = sizes(k++); ring.push(bytes.subarray(p, p + n)); p += n; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cutOf = (r, from) => { const c = r.cut(from); return c && { from: c.from, to: c.to, bytes: Buffer.concat(c.parts.map((x) => Buffer.from(x))) }; };

// 1) video, a frame every 100 ms for 10 s, a key frame and a new cluster every second
const frames = Array.from({ length: 100 }, (_, i) => ({ t: i * 100, key: i % 10 === 0 }));
const file = webm(frames, (f) => f.key);
const whole = webmRing({ keepMs: 3000 });
whole.push(file);
const span = whole.span();
check("cửa sổ 3 s: phần giữ bắt đầu ở cụm khung chính 6000 (mới nhất 9900 − 3000 = 6900 → khung chính gần nhất trước đó)", span.from === 6000 && span.to === 9900, JSON.stringify(span));
check("bỏ đúng 6 cụm cũ", span.dropped === 6 && span.clusters === 4);

let pieces = true;
for (const n of [1, 2, 3, 7, 13, 64, 1000]) {
  const r = webmRing({ keepMs: 3000 });
  feedAll(r, file, () => n);
  if (!same(r.span(), span) || !cutOf(r).bytes.equals(cutOf(whole).bytes)) pieces = false;
}
const rnd = webmRing({ keepMs: 3000 });
let seed = 7;
feedAll(rnd, file, () => 1 + ((seed = (seed * 1103515245 + 12345) % 2147483648) % 97));
check("cùng một kết quả dù byte tới từng mẩu (1, 2, 3, 7, 13, 64, 1000 byte, ngẫu nhiên)", pieces && same(rnd.span(), span) && cutOf(rnd).bytes.equals(cutOf(whole).bytes));

const c1 = cutOf(whole);
const back = readBack(c1.bytes);
check("file cắt: cụm đầu ở thời điểm 0, khung đầu là khung chính", back.firstTcs[0] === 0 && back.blocks[0].t === 0 && back.blocks[0].key, `cụm: ${back.firstTcs.join(",")}`);
check("file cắt: đủ 40 khung 6000–9900, khoảng cách giữ nguyên 100 ms, đúng thứ tự",
  back.blocks.length === 40 && back.blocks.every((x, k) => x.t === k * 100 && x.i === 60 + k), `${back.blocks.length} khung`);
check("cut() báo thời gian thật của khung đầu và cuối (6000, 9900)", c1.from === 6000 && c1.to === 9900);

// 2) the window is wider than what is kept: cut(from) chooses the last key cluster at or before `from`
const wide = webmRing({ keepMs: 6000 });
wide.push(file);
check("cut(7500) bắt đầu ở 7000; cut(7000) ở 7000; cut(6999) ở 6000; cut(0) ở cụm khung chính đầu tiên còn giữ (3000)",
  cutOf(wide, 7500).from === 7000 && cutOf(wide, 7000).from === 7000 && cutOf(wide, 6999).from === 6000 && cutOf(wide, 0).from === 3000,
  [7500, 7000, 6999, 0].map((x) => cutOf(wide, x).from).join(", "));

// 3) clusters every second but a key frame only every 3 s: never start at a cluster without a key frame
const sparse = Array.from({ length: 100 }, (_, i) => ({ t: i * 100, key: i % 30 === 0 }));
const sf = webmRing({ keepMs: 2000 });
sf.push(webm(sparse, (f, i) => i % 10 === 0));
const sb = readBack(cutOf(sf).bytes);
check("khung chính thưa (3 s) mà cụm mỗi 1 s: phần giữ vẫn bắt đầu ở khung chính (6000), không ở cụm 7000",
  sf.span().from === 6000 && sb.blocks[0].key && sb.blocks.length === 40, `từ ${sf.span().from}`);

// 4) nothing playable yet: no key frame at all
const nk = webmRing({ keepMs: 2000 });
nk.push(webm(Array.from({ length: 20 }, (_, i) => ({ t: i * 100, key: false })), (f, i) => i % 10 === 0));
check("chưa có khung chính nào: cut() = null (không lưu file không phát được)", nk.cut() === null);

// 5) sound only: every cluster may start a file
const audio = webmRing({ keepMs: 2000 });
audio.push(webm(Array.from({ length: 100 }, (_, i) => ({ t: i * 60, key: false })), (f, i) => i % 8 === 0, { tracks: [[1, 2]] }));
const as = audio.span();
check("chỉ tiếng: mọi cụm đều bắt đầu được; giữ ≥ 2000 ms, bắt đầu ở cụm gần nhất trước mốc", as.to - as.from >= 2000 && as.to - as.from < 2000 + 8 * 60, JSON.stringify(as));

// 6) video + sound in one file (the whole-screen part): key = the first VIDEO frame of the cluster
const mixed = [];
for (let i = 0; i < 100; i++) { mixed.push({ t: i * 100, key: i % 10 === 0, track: 1 }); mixed.push({ t: i * 100 + 20, key: false, track: 2 }); }
const mx = webmRing({ keepMs: 3000 });
mx.push(webm(mixed, (f) => f.track === 1 && f.key, { tracks: [[1, 1], [2, 2]] }));
const mb = readBack(cutOf(mx).bytes);
check("hình + tiếng: bắt đầu ở cụm có khung hình chính, giữ cả tiếng", mx.span().from === 6000 && mb.blocks[0].key && mb.blocks.some((x) => x.track === 2));

// 7) clusters of known size (other writers) are read the same way
const known = webmRing({ keepMs: 3000 });
known.push(webm(frames, (f) => f.key, { knownSize: true }));
const times = ({ from, to, clusters, dropped }) => ({ from, to, clusters, dropped }); // bytes differ: a known size is shorter than "unknown"
check("cụm có kích thước ghi sẵn: cùng các mốc thời gian và số cụm", same(times(known.span()), times(span)), JSON.stringify(known.span()));

// 8) BlockGroups (Chrome's canvas recordings, the whole-screen part): key = a group without ReferenceBlock
const grp = webmRing({ keepMs: 3000 });
grp.push(webm(frames, (f) => f.key, { groups: true }));
const gb = readBack(cutOf(grp).bytes);
check("khối dạng nhóm (BlockGroup, như Chrome ghi canvas): cùng các mốc; file cắt mở bằng khung chính", same(times(grp.span()), times(span))
  && gb.blocks[0].key && gb.blocks.length === 40 && gb.blocks.filter((x) => x.key).length === 4, JSON.stringify(grp.span()));
// …and the opposite: with ReferenceBlock in EVERY group, nothing is a key frame, so nothing can be cut
const noKey = webmRing({ keepMs: 3000 });
noKey.push(webm(frames.map((f) => ({ ...f, key: false })), (f, i) => i % 10 === 0, { groups: true }));
check("nhóm khối nào cũng trỏ về khung trước → không có khung chính → không cắt", noKey.cut() === null);

// 9) a real recording, if given
const real = process.argv[2];
if (real) {
  const r = webmRing({ keepMs: 3000 });
  r.push(readFileSync(real));
  const c = r.cut();
  const rb = c && readBack(Buffer.concat(c.parts.map((x) => Buffer.from(x))));
  check(`file thật ${real}: cắt được, khung đầu ở 0`, !!c && rb.firstTcs[0] === 0, JSON.stringify(r.span()));
}

const bad = results.filter((x) => !x).length;
console.log(`\n${results.length - bad} đạt, ${bad} trượt`);
process.exit(bad ? 1 : 0);
