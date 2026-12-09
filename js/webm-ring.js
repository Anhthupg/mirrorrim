// A WebM file that keeps only its last N seconds: the "remember the last 90 seconds" memory (memory.js) feeds it the
// bytes Chrome's MediaRecorder gives, and it keeps them as the file's head (EBML header, Info, Tracks) plus a list of
// clusters (Matroska "Cluster": a run of frames). Clusters older than the window are dropped, but the kept part always
// begins with a cluster whose first video frame is a KEY frame (a frame that needs no earlier frame), so the saved
// file plays from its first frame. cut() gives a complete file: the head, then the clusters, their times moved so the
// file starts at 0 (the true times go to the event log).
// Pure: bytes in, bytes out; no browser API, so tools/webm_ring_check.mjs runs it in node on real recordings.
// Matroska element ids: https://www.matroska.org/technical/elements.html (EBML: RFC 8794).

const ID = {
  EBML: 0x1a45dfa3, SEGMENT: 0x18538067, SEEKHEAD: 0x114d9b74, INFO: 0x1549a966, TIMESCALE: 0x2ad7b1,
  TRACKS: 0x1654ae6b, TRACKENTRY: 0xae, TRACKNUMBER: 0xd7, TRACKTYPE: 0x83, CLUSTER: 0x1f43b675, CUES: 0x1c53bb6b,
  VOID: 0xec, TIMECODE: 0xe7, SIMPLEBLOCK: 0xa3, BLOCKGROUP: 0xa0, BLOCK: 0xa1, REFERENCEBLOCK: 0xfb,
};
// Elements that live inside a cluster (Matroska: Timestamp, SilentTracks, Position, PrevSize, SimpleBlock, BlockGroup,
// EncryptedBlock, Void, CRC-32). Anything else ends the cluster.
const IN_CLUSTER = new Set([0xe7, 0x5854, 0xa7, 0xab, 0xa3, 0xa0, 0xaf, 0xec, 0xbf]);
// Kept in the head of a saved file. SeekHead and Cues point at byte positions that are no longer true; Void is padding.
const DROP_HEAD = new Set([ID.SEEKHEAD, ID.CUES, ID.VOID]);
const SEGMENT_UNKNOWN = Uint8Array.of(0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff); // size "unknown": a live file

// Element id (1–4 bytes, marker bit kept) at p, or null if the bytes are not all here yet.
function readId(b, p) {
  if (p >= b.length) return null;
  const x = b[p];
  const len = x & 0x80 ? 1 : x & 0x40 ? 2 : x & 0x20 ? 3 : x & 0x10 ? 4 : 0;
  if (!len) throw new Error(`webm: bad element id at byte ${p}`);
  if (p + len > b.length) return null;
  let id = 0;
  for (let i = 0; i < len; i++) id = id * 256 + b[p + i];
  return { id, len };
}

// Variable-size number (1–8 bytes, marker removed) at p: {value, len, unknown}; null if not all here yet.
function readVint(b, p) {
  if (p >= b.length) return null;
  const x = b[p];
  let len = 1;
  let mask = 0x80;
  while (len <= 8 && !(x & mask)) { len++; mask >>= 1; }
  if (len > 8) throw new Error(`webm: bad size at byte ${p}`);
  if (p + len > b.length) return null;
  let value = x & (mask - 1);
  let unknown = value === mask - 1;
  for (let i = 1; i < len; i++) {
    value = value * 256 + b[p + i];
    if (b[p + i] !== 0xff) unknown = false;
  }
  return { value, len, unknown };
}

const readUint = (b, p, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[p + i]; return v; };

// Children of a master element's data: [{id, data}].
function children(data) {
  const out = [];
  let p = 0;
  while (p < data.length) {
    const id = readId(data, p);
    const sz = id && readVint(data, p + id.len);
    if (!sz || sz.unknown) break;
    const start = p + id.len + sz.len;
    out.push({ id: id.id, data: data.subarray(start, start + sz.value) });
    p = start + sz.value;
  }
  return out;
}

// keepMs: how much to keep (the newest frame's time minus keepMs is the oldest time that must stay).
export function webmRing({ keepMs }) {
  let buf = new Uint8Array(0);
  const head = []; // byte arrays of the file's head, in order (segment header rewritten as "size unknown")
  let scale = 1; // ms per timecode unit (Info › TimestampScale; 1 000 000 ns = 1 ms is Chrome's)
  const video = new Set(); // track numbers that are video
  const clusters = []; // {tc, first, last, key, parts: [Uint8Array], tcAt: {i, off, n}, bytes}
  let cur = null;
  let newest = null; // time of the newest frame seen (ms, the recorder's own time)
  let dropped = 0; // clusters dropped so far (for the check tool)

  // A frame: which track, when (block data = track number, signed 16-bit time from the cluster's, flags), key frame?
  function frame(data, key) {
    const tn = readVint(data, 0);
    const rel = (data[tn.len] << 24 >> 16) | data[tn.len + 1];
    const at = (cur.tc + rel) * scale;
    if (cur.first === null) cur.first = at;
    cur.last = Math.max(cur.last ?? at, at);
    newest = Math.max(newest ?? at, at);
    if (video.has(tn.value) && cur.key === null) cur.key = key(data[tn.len + 2]);
  }
  // SimpleBlock: the key flag is bit 0x80 of its flags. BlockGroup (Chrome writes these for a canvas picture, whose
  // alpha goes in BlockAdditions: measured 9/12/2026): a Block, and a ReferenceBlock only if the frame needs an earlier
  // one, so a group without ReferenceBlock is a key frame.
  const simple = (el, hl) => frame(el.subarray(hl), (flags) => !!(flags & 0x80));
  function group(el, hl) {
    const kids = children(el.subarray(hl));
    const b = kids.find((k) => k.id === ID.BLOCK);
    if (b) frame(b.data, () => !kids.some((k) => k.id === ID.REFERENCEBLOCK));
  }

  function readTracks(data) {
    for (const e of children(data)) {
      if (e.id !== ID.TRACKENTRY) continue;
      const kids = children(e.data);
      const num = kids.find((k) => k.id === ID.TRACKNUMBER);
      const type = kids.find((k) => k.id === ID.TRACKTYPE);
      if (num && type && readUint(type.data, 0, type.data.length) === 1) video.add(readUint(num.data, 0, num.data.length));
    }
  }

  function parse() {
    let p = 0;
    for (;;) {
      const id = readId(buf, p);
      const sz = id && readVint(buf, p + id.len);
      if (!sz) break;
      const hl = id.len + sz.len;
      if (id.id === ID.SEGMENT) { // enter it; the saved file's segment has "unknown" size
        head.push(SEGMENT_UNKNOWN);
        p += hl;
        continue;
      }
      if (id.id === ID.CLUSTER) { // enter it; a new cluster begins (its header is kept as it came)
        cur = { tc: 0, first: null, last: null, key: null, parts: [buf.slice(p, p + hl)], tcAt: null, bytes: hl };
        clusters.push(cur);
        p += hl;
        continue;
      }
      if (sz.unknown) throw new Error(`webm: element ${id.id.toString(16)} of unknown size`);
      if (p + hl + sz.value > buf.length) break; // the rest of this element comes with the next bytes
      const el = buf.slice(p, p + hl + sz.value);
      if (cur && IN_CLUSTER.has(id.id)) {
        if (id.id === ID.TIMECODE) { cur.tc = readUint(el, hl, sz.value); cur.tcAt = { i: cur.parts.length, off: hl, n: sz.value }; }
        if (id.id === ID.SIMPLEBLOCK) simple(el, hl);
        if (id.id === ID.BLOCKGROUP) group(el, hl);
        cur.parts.push(el);
        cur.bytes += el.length;
      } else if (cur) {
        cur = null; // a top-level element after the clusters (Cues, Tags…): the cluster has ended; not kept
      } else if (!DROP_HEAD.has(id.id)) {
        if (id.id === ID.INFO) {
          const ts = children(el.subarray(hl)).find((k) => k.id === ID.TIMESCALE);
          if (ts) scale = readUint(ts.data, 0, ts.data.length) / 1e6;
        }
        if (id.id === ID.TRACKS) readTracks(el.subarray(hl));
        head.push(el);
      }
      p += hl + sz.value;
    }
    buf = buf.slice(p);
  }

  // Drop whole clusters that are older than the window, keeping a key-frame cluster first. (A file with no video track
  // counts every cluster as a key cluster: every sound frame can be decoded on its own.)
  const isKey = (c) => (video.size ? c.key === true : c.first !== null);
  function prune() {
    if (newest === null) return;
    const edge = newest - keepMs;
    let k = -1;
    for (let i = 0; i < clusters.length; i++) {
      if (clusters[i].first === null || clusters[i].first > edge) break;
      if (isKey(clusters[i])) k = i;
    }
    if (k > 0) { clusters.splice(0, k); dropped += k; }
  }

  return {
    push(bytes) {
      const b = new Uint8Array(bytes);
      const joined = new Uint8Array(buf.length + b.length);
      joined.set(buf);
      joined.set(b, buf.length);
      buf = joined;
      parse();
      prune();
    },
    // Kept time span (the recorder's own ms) and size.
    span() {
      const firstKey = clusters.find(isKey);
      return { from: firstKey ? firstKey.first : null, to: newest, bytes: head.reduce((n, x) => n + x.length, 0) + clusters.reduce((n, c) => n + c.bytes, 0), clusters: clusters.length, dropped };
    },
    // A complete file of everything from the last key cluster at or before fromMs (or the first one kept) to now,
    // times moved to start at 0: {parts: [Uint8Array] (a Blob's parts), from, to} (from/to: the recorder's own ms of
    // the first and last frame in the file), or null if nothing playable is kept yet.
    cut(fromMs = -Infinity) {
      let k = -1;
      for (let i = 0; i < clusters.length; i++) {
        if (!isKey(clusters[i])) continue;
        if (k < 0 || clusters[i].first <= fromMs) k = i;
        if (clusters[i].first > fromMs) break;
      }
      if (k < 0 || !head.length) return null;
      const keep = clusters.slice(k);
      const base = keep[0].tc;
      const parts = [...head];
      for (const c of keep) {
        c.parts.forEach((x, i) => {
          if (!c.tcAt || i !== c.tcAt.i) return parts.push(x);
          const y = x.slice(); // the cluster's time, minus the first kept cluster's, in the same number of bytes
          let v = c.tc - base;
          for (let j = c.tcAt.n - 1; j >= 0; j--) { y[c.tcAt.off + j] = v % 256; v = Math.floor(v / 256); }
          parts.push(y);
        });
      }
      return { parts, from: keep[0].first, to: keep.reduce((m, c) => Math.max(m, c.last ?? m), keep[0].first), base: base * scale };
    },
  };
}
