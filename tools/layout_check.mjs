#!/usr/bin/env node
// Checks js/layouts.js arrange() both ways, in Node (no browser):
//   the grid gives the pictures the LARGEST area the stage allows (9/12/2026: «luôn luôn diện tích coi là lớn nhất»):
//   ultrawide, laptop, upright phones; checked against every other way of cutting the views into rows, the largest
//   area being computed here a second, independent way; and the checker itself must turn red on a smaller layout
//   every view keeps its picture's own shape (no frame wider or taller than its picture), inside the stage, no overlap,
//   views 1→4 in reading order; "row" is one row; "single" fills; "focus" puts the small views where the large one
//   is largest
//   node tools/layout_check.mjs     → ĐẠT / TRƯỢT, exit code 1 if any fails
import { arrange, GAP } from "../js/layouts.js";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${detail ? " · " + detail : ""}`); };
const A = 16 / 9; // landscape camera
const P = 9 / 16; // phone held upright
const k = (x) => `${Math.round(x / 1000)}k px²`;
const aspectsOf = (list) => Object.fromEntries(list.map((a, i) => [i, a]));
const slots = (n) => [...Array(n).keys()];
const sum = (xs) => xs.reduce((x, y) => x + y, 0);

// ---- area, computed independently of arrange(): rows of pictures (their shapes), all one height, gaps around ----
function rowsArea(rows, W, H) {
  const h = Math.min((H - (rows.length + 1) * GAP) / rows.length, ...rows.map((r) => (W - (r.length + 1) * GAP) / sum(r)));
  return h * h * sum(rows.flat());
}
function largest(asp, W, H) {
  let top = 0;
  for (let mask = 0; mask < 2 ** (asp.length - 1); mask++) { // every way of cutting the views, in order, into rows
    const rows = [[]];
    asp.forEach((a, i) => { if (i > 0 && (mask >> (i - 1)) & 1) rows.push([]); rows[rows.length - 1].push(a); });
    top = Math.max(top, rowsArea(rows, W, H));
  }
  return top;
}
const covered = (res) => sum(Object.values(res.rects).map((r) => r.w * r.h)); // measured from the rectangles
const isLargest = (res, asp, W, H) => covered(res) >= largest(asp, W, H) * 0.99 - 1e-6; // 1% = the tie allowance

// ---- shape, bounds, overlap, order ----
function sound(res, act, asp, W, H) {
  const rs = act.map((s) => ({ s, ...res.rects[s] }));
  const e = 1e-6;
  const shape = rs.every((r, i) => Math.abs(r.w / r.h - asp[i]) < e);
  const inside = rs.every((r) => r.x >= GAP - e && r.y >= GAP - e && r.x + r.w <= W - GAP + e && r.y + r.h <= H - GAP + e);
  const apart = rs.every((a, i) => rs.every((b, j) => j <= i || a.x + a.w + GAP <= b.x + e || b.x + b.w + GAP <= a.x + e
    || a.y + a.h + GAP <= b.y + e || b.y + b.h + GAP <= a.y + e));
  const order = [...rs].sort((a, b) => (Math.abs(a.y - b.y) < 1 ? a.x - b.x : a.y - b.y)).map((r) => r.s).join() === act.join();
  return { ok: shape && inside && apart && order, shape, inside, apart, order };
}

const grid = (asp, W, H) => arrange("grid", slots(asp.length), 0, { W, H, aspects: aspectsOf(asp) });

// laptop with the menu open (the stage ≈ 1172 × 982): two landscape cameras
let r = grid([A, A], 1172, 982);
const side = arrange("row", [0, 1], 0, { W: 1172, H: 982, aspects: aspectsOf([A, A]) });
check("2 camera, laptop mở menu → trên dưới (to hơn cạnh nhau)", r.how.rows.join() === "1,1" && covered(r) > 2 * covered(side),
  `trên dưới ${k(covered(r))} · cạnh nhau ${k(covered(side))}`);
check("bộ kiểm tự thử: cách xếp nhỏ hơn (ở đây: cạnh nhau) bị bắt là KHÔNG lớn nhất", !isLargest(side, [A, A], 1172, 982) && isLargest(r, [A, A], 1172, 982));

// ultrawide screens
r = grid([A, A], 3440, 1440);
check("2 camera, ultrawide 21:9 → cạnh nhau", r.how.rows.join() === "2", `${JSON.stringify(r.how)} · ${k(covered(r))}`);
r = grid([A, A, A, A], 3440, 1440);
check("4 camera, ultrawide 21:9 → 2 × 2", r.how.rows.join() === "2,2", `${k(covered(r))} · một hàng sẽ là ${k(rowsArea([[A, A, A, A]], 3440, 1440))}`);
r = grid([A, A, A, A], 5120, 1440);
check("4 camera, siêu rộng 32:9 → một hàng", r.how.rows.join() === "4", `${k(covered(r))} · 2 × 2 sẽ là ${k(rowsArea([[A, A], [A, A]], 5120, 1440))}`);
r = grid([A, A, A, A], 1600, 1000);
check("4 camera, màn 16:10 → 2 × 2", r.how.rows.join() === "2,2");

// upright phones keep their shape
r = grid([P, P, P, P], 1172, 982);
check("4 điện thoại dựng đứng, laptop → một hàng, mỗi ô dọc", r.how.rows.join() === "4" && Object.values(r.rects).every((x) => x.h > x.w),
  `${k(covered(r))} · 2 × 2 sẽ là ${k(rowsArea([[P, P], [P, P]], 1172, 982))}`);
r = grid([A, P], 1172, 982);
check("1 camera ngang + 1 điện thoại dọc → cạnh nhau, cùng chiều cao, mỗi ô đúng hình của nó",
  r.how.rows.join() === "2" && Math.abs(r.rects[0].h - r.rects[1].h) < 1e-6 && sound(r, [0, 1], [A, P], 1172, 982).shape);

// a tie (within 1%) follows the stage's long side, as in Final Cut Pro
r = grid([A, A], 1768, 1000);
const rTall = grid([A, A], 1000, 1768);
check("hoà (chênh dưới 1%): khung ngang → cạnh nhau; khung dọc → trên dưới", r.how.rows.join() === "2" && rTall.how.rows.join() === "1,1");

// every stage, every mix of shapes: the largest area, sound rectangles
const STAGES = [[1172, 982], [1512, 982], [1920, 1080], [3440, 1440], [5120, 1440], [2560, 1080], [820, 1180], [1000, 1000], [390, 844]];
const SHAPES = [A, 4 / 3, P, 3 / 4];
let tried = 0;
const bad = [];
for (const [W, H] of STAGES) {
  for (let n = 1; n <= 4; n++) {
    for (let m = 0; m < SHAPES.length ** n; m++) {
      const asp = slots(n).map((i) => SHAPES[Math.floor(m / SHAPES.length ** i) % SHAPES.length]);
      const res = grid(asp, W, H);
      const s = sound(res, slots(n), asp, W, H);
      tried += 1;
      if (!isLargest(res, asp, W, H) || !s.ok) bad.push(`${W}×${H} [${asp.map((a) => a.toFixed(2))}] ${JSON.stringify(s)}`);
    }
  }
}
check("vét cạn: mọi cỡ màn hình × mọi cách trộn hình ngang/dọc → diện tích lớn nhất, đúng hình, trong khung, không chồng, đúng thứ tự",
  !bad.length, `${tried} trường hợp${bad.length ? " · sai: " + bad.slice(0, 3).join(" | ") : ""}`);

// the other layouts
r = arrange("row", [0, 1, 2, 3], 0, { W: 820, H: 1180, aspects: {} });
check("“Một hàng” vẫn là một hàng, kể cả khung dọc", r.how.rows.join() === "4" && sound(r, [0, 1, 2, 3], [A, A, A, A], 820, 1180).ok);
r = arrange("single", [0, 1, 2], 1, { W: 1172, H: 982, aspects: {} });
const fills = r.rects[1] && (Math.abs(r.rects[1].w - (1172 - 2 * GAP)) < 1e-6 || Math.abs(r.rects[1].h - (982 - 2 * GAP)) < 1e-6);
check("“Chỉ một góc” → đúng góc đó, chạm hai mép khung", Object.keys(r.rects).join() === "1" && fills);
r = arrange("grid", [2], 2, { W: 1172, H: 982, aspects: { 2: P } });
check("1 góc (điện thoại dọc) → chạm mép trên và dưới, ô dọc", Math.abs(r.rects[2].h - (982 - 2 * GAP)) < 1e-6 && r.rects[2].w < r.rects[2].h);
let f = arrange("focus", [0, 1, 2], 1, { W: 1600, H: 900, aspects: {} });
check("“Một góc lớn”, khung ngang → các góc nhỏ thành cột bên cạnh, góc ghim cao gấp 3",
  f.how.focus === "side" && Math.abs(f.rects[1].h - 3 * f.rects[0].h) < 1e-6 && f.rects[0].x > f.rects[1].x, JSON.stringify(f.how));
f = arrange("focus", [0, 1, 2], 2, { W: 820, H: 1180, aspects: {} });
check("“Một góc lớn”, khung dọc → các góc nhỏ thành hàng bên dưới", f.how.focus === "under" && f.rects[0].y > f.rects[2].y, JSON.stringify(f.how));
f = arrange("focus", [0, 1], 0, { W: 1172, H: 982, aspects: aspectsOf([P, A]) });
check("“Một góc lớn” ghim điện thoại dọc → góc nhỏ đặt bên cạnh (chỗ góc lớn to hơn)", f.how.focus === "side", JSON.stringify(f.how));
r = arrange("grid", [0, 1], 0, null);
check("khung chưa đo → không đặt góc nào, không lỗi", Object.keys(r.rects).length === 0);

process.exit(results.every(Boolean) ? 0 : 1);
