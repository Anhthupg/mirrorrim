#!/usr/bin/env node
// Checks js/gesture.js on drawn test poses (picture pixels, person facing the camera, y down), for both point formats
// (YOLO's COCO 17 and MediaPipe's 33):
//   node tools/gesture_check.mjs
// The X over the head must be seen; poses that must NOT count: ballet's fifth position "en haut" (arms up, hands
// close, not crossed), arms folded on the chest (crossed, but below the head), the X with an elbow unsure, no head
// seen. The countdown: fires after 3 s held; not before; a missed frame (under 0.5 s) does not restart it, a longer
// gap does; holding on after it fired does not fire again; let go 1 s, then 3 s more fires again; two views count
// separately. These are drawn poses: how sure the models are about crossed forearms on real people is NOT measured
// here. Prints ĐẠT / TRƯỢT per check; exit 1 if any fails.
import { GESTURES, tracker, crossing, best, ROOM_MIN } from "../js/gesture.js";
import { SKELETONS } from "../js/skeletons.js";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${detail ? " · " + detail : ""}`); };
const G = GESTURES.find((g) => g.id === "x_over_head");
G.test = (p, c) => G.explain(p, c).at || null; // the checks below ask "seen or not"

// A standing person; the player's left is on the picture's right (facing the camera).
const BODY = {
  nose: [320, 100], left_eye: [330, 90], right_eye: [310, 90], left_ear: [345, 95], right_ear: [295, 95],
  left_shoulder: [370, 160], right_shoulder: [270, 160], left_hip: [355, 300], right_hip: [285, 300],
  left_knee: [355, 390], right_knee: [285, 390], left_ankle: [355, 470], right_ankle: [285, 470],
};
const ARMS = {
  x_over_head: { left_elbow: [400, 80], left_wrist: [300, 20], right_elbow: [240, 80], right_wrist: [340, 20] },
  fifth_en_haut: { left_elbow: [400, 70], left_wrist: [345, 15], right_elbow: [240, 70], right_wrist: [295, 15] },
  folded_on_chest: { left_elbow: [380, 230], left_wrist: [290, 200], right_elbow: [260, 230], right_wrist: [350, 200] },
  arms_down: { left_elbow: [380, 230], left_wrist: [385, 300], right_elbow: [260, 230], right_wrist: [255, 300] },
  x_at_face: { left_elbow: [395, 150], left_wrist: [300, 70], right_elbow: [245, 150], right_wrist: [340, 70] }, // crossed in front of the face
};
const person = (fmt, arms, { unsure = [], conf = 0.9 } = {}) => ({
  fmt,
  kpts: SKELETONS[fmt].names.map((n) => {
    const P = arms[n] || BODY[n];
    return P ? [P[0], P[1], unsure.includes(n) ? 0.2 : conf] : [0, 0, 0];
  }),
});

check("hai đoạn cắt nhau: điểm cắt đúng; song song hoặc không chạm: null",
  JSON.stringify(crossing([400, 80], [300, 20], [240, 80], [340, 20]).map((x) => Math.round(x))) === "[320,32]"
  && crossing([0, 0], [10, 0], [0, 5], [10, 5]) === null && crossing([0, 0], [1, 1], [5, 0], [6, -1]) === null);

for (const fmt of ["coco17", "mp33"]) {
  const hit = G.test(person(fmt, ARMS.x_over_head), 0.5);
  check(`${fmt}: chữ X trên đầu → thấy (điểm đếm ngược ở chỗ hai cẳng tay chéo)`, !!hit && Math.round(hit.x) === 320 && Math.round(hit.y) === 32, JSON.stringify(hit));
  for (const k of ["fifth_en_haut", "folded_on_chest", "arms_down", "x_at_face"]) {
    check(`${fmt}: ${k} → KHÔNG tính`, G.test(person(fmt, ARMS[k]), 0.5) === null);
  }
  check(`${fmt}: chữ X nhưng khuỷu tay không chắc (dưới ngưỡng) → không tính`, G.test(person(fmt, ARMS.x_over_head, { unsure: ["left_elbow"] }), 0.5) === null);
  const noHead = person(fmt, ARMS.x_over_head, { unsure: SKELETONS[fmt].names.filter((n) => /nose|eye|ear/.test(n)) });
  check(`${fmt}: chữ X mà không thấy đầu → không tính (không biết "trên đầu")`, G.test(noHead, 0.5) === null);
}

// ---- why not (the menu's "Now" line) ----
const why = (people, c = 0.5) => best(G, people, c);
check("lý do: không có người → no_person", why([]).why === "no_person");
check("lý do: vai không chắc → no_shoulders", why([person("coco17", ARMS.x_over_head, { unsure: ["left_shoulder"] })]).why === "no_shoulders");
check("lý do: không thấy đầu → no_head", why([person("coco17", ARMS.x_over_head, { unsure: ["nose", "left_eye", "right_eye", "left_ear", "right_ear"] })]).why === "no_head");
const noWrists = why([person("coco17", ARMS.x_over_head, { unsure: ["left_wrist", "right_wrist"] })]);
check("lý do: cổ tay không chắc → no_arms, kể đúng hai cổ tay, kèm độ tin cậy 0.2", noWrists.why === "no_arms"
  && JSON.stringify(noWrists.missing) === JSON.stringify(["left_wrist", "right_wrist"]) && noWrists.conf.left_wrist === 0.2 && noWrists.conf.left_elbow === 0.9, JSON.stringify(noWrists));
check("lý do: tay thế 5 → not_crossed; khoanh tay → below_head; chữ X → ok", why([person("coco17", ARMS.fifth_en_haut)]).why === "not_crossed"
  && why([person("coco17", ARMS.folded_on_chest)]).why === "below_head" && why([person("coco17", ARMS.x_over_head)]).why === "ok");
check("nhiều người: lấy người tiến xa nhất (X thắng khoanh tay)", why([person("coco17", ARMS.folded_on_chest), person("coco17", ARMS.x_over_head)]).why === "ok");
// room above the head: the drawn person has the top of the head at y 60 and size 100 → 0.6; the same person moved
// 40 px up (head near the picture's top edge, as when sitting close under a laptop camera) → 0.2
const up = (pp, dy) => ({ ...pp, kpts: pp.kpts.map(([x, y, c]) => [x, y - dy, c]) });
const roomFar = why([person("coco17", ARMS.arms_down)]).room;
const roomNear = why([up(person("coco17", ARMS.arms_down), 40)]).room;
check(`chỗ trên đầu: người đứng xa đỉnh khung → ${roomFar} ≥ ${ROOM_MIN}; đầu sát đỉnh khung → ${roomNear} < ${ROOM_MIN} (gợi ý lùi xa)`, roomFar >= ROOM_MIN && roomNear < ROOM_MIN);
const tn = tracker(G);
tn.feed(0, 1000, [person("coco17", ARMS.fifth_en_haut)], 0.5);
tn.feed(1, 1100, [], 0.5);
const nw = tn.now(1200);
check("now(): mỗi góc một dòng, theo thứ tự góc, cũ hơn 1,5 s thì bỏ", nw.length === 2 && nw[0].i === 0 && nw[0].why === "not_crossed" && nw[1].why === "no_person" && tn.now(2700).length === 0,
  JSON.stringify(nw.map((x) => [x.i, x.why])));

// ---- the countdown ----
const X = [person("coco17", ARMS.x_over_head)];
const DOWN = [person("coco17", ARMS.arms_down)];
const run = (steps) => { // steps: [[view, ms, people]] → fires [ms]
  const tr = tracker(G);
  return steps.flatMap(([i, ms, people]) => (tr.feed(i, ms, people, 0.5).fire ? [ms] : []));
};
const every = (from, to, step, people, i = 0) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, k) => [i, from + k * step, people]);

check("giữ 3 s (khung mỗi 200 ms) → lưu đúng lúc đủ 3000 ms", JSON.stringify(run(every(0, 4000, 200, X))) === "[3000]", JSON.stringify(run(every(0, 4000, 200, X))));
check("giữ 2,8 s rồi bỏ tay → không lưu", run([...every(0, 2800, 200, X), ...every(3000, 6000, 200, DOWN)]).length === 0);
const missed = [...every(0, 1400, 200, X), ...every(1800, 4000, 200, X)]; // 400 ms without the pose
check("hụt 400 ms giữa chừng (model chưa chắc) → vẫn đếm tiếp, lưu lúc 3000", JSON.stringify(run(missed)) === "[3000]", JSON.stringify(run(missed)));
const gap = [...every(0, 1400, 200, X), ...every(1400 + 700, 6000, 200, X)]; // 700 ms gap: starts again at 2100
check("hụt 700 ms → đếm lại từ đầu (lưu lúc 2100 + 3000 = 5100)", JSON.stringify(run(gap)) === "[5100]", JSON.stringify(run(gap)));
check("vẫn giữ sau khi đã lưu → không lưu lần hai", run(every(0, 9000, 200, X)).length === 1);
const again = [...every(0, 3400, 200, X), ...every(3600, 4600, 200, DOWN), ...every(4800, 8000, 200, X)];
check("bỏ tay 1 s rồi giữ lại 3 s → lưu lần hai (3000, 7800)", JSON.stringify(run(again)) === "[3000,7800]", JSON.stringify(run(again)));
const short = [...every(0, 3400, 200, X), ...every(3600, 4000, 200, DOWN), ...every(4200, 8000, 200, X)];
check("bỏ tay chưa đủ 1 s → chưa bắt lại được", run(short).length === 1, JSON.stringify(run(short)));
// two views take turns (one detector for all views): each counts on its own; only one save
const two = [];
for (let t = 0; t <= 4000; t += 200) two.push([t % 400 === 0 ? 0 : 1, t, X]);
// view 1 sees it at 0, 400 … 3200; view 2 at 200 … 3000: view 1 is the first to have held it 3 s (at 3200)
check("hai góc cùng thấy (thay phiên, mỗi góc 400 ms một khung) → lưu một lần, lúc góc đầu tiên đủ 3 s (3200)", JSON.stringify(run(two)) === "[3200]", JSON.stringify(run(two)));

// the drawing: what cue() says while counting and after
const tr = tracker(G);
every(0, 1200, 200, X).forEach(([i, ms, p]) => tr.feed(i, ms, p, 0.5));
const c1 = tr.cue(0, 1250);
every(1400, 3200, 200, X).forEach(([i, ms, p]) => tr.feed(i, ms, p, 0.5));
const c2 = tr.cue(0, 3250);
check("vòng đếm: sau 1,2 s còn 2 giây, 40%; sau khi lưu: dấu xong", c1 && c1.left === 2 && Math.abs(c1.frac - 0.4) < 1e-9 && !c1.done && c2 && c2.done,
  JSON.stringify([c1, c2]));
check("không thấy tư thế > 0,5 s → không vẽ gì", tr.cue(0, 3200 + 600) === null && tr.cue(1, 3250) === null);

const bad = results.filter((x) => !x).length;
console.log(`\n${results.length - bad} đạt, ${bad} trượt`);
process.exit(bad ? 1 : 0);
