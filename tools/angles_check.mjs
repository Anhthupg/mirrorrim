#!/usr/bin/env node
// Checks js/angles.js both ways (no browser): right angle → 90°, straight → 180°, upright → 0°, a point below the
// confidence threshold → no number, the wrist only with both the body's elbow and a hand at that wrist, finger joints
// for every hand. Also: every angle's point names exist in the skeleton registry (a typo would silently show nothing).
//   node tools/angles_check.mjs     → ĐẠT / TRƯỢT per check, exit code 1 if any fails
import { ANGLES, measure } from "../js/angles.js";
import { SKELETONS, HAND21_NAMES } from "../js/skeletons.js";

const results = [];
const check = (name, ok, got = "") => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${got !== "" ? ` · ${got}` : ""}`); };
const near = (a, b, tol = 0.5) => a != null && Math.abs(a - b) <= tol;

// a COCO person: every point at (0, 0) with confidence 0, then the ones we set
const person = (pts) => {
  const names = SKELETONS.coco17.names;
  return { fmt: "coco17", kpts: names.map((n) => (pts[n] ? [...pts[n], pts[n][2] ?? 0.9] : [0, 0, 0])) };
};
const deg = (list, id) => list.find((x) => x.id === id)?.deg;

// left elbow at a right angle: shoulder above the elbow, wrist to the side
let p = person({ left_shoulder: [100, 100], left_elbow: [100, 200], left_wrist: [200, 200], left_hip: [100, 300] });
let m = measure([p], [], ["elbow_L", "shoulder_L"]);
check("khuỷu vuông → 90°", near(deg(m, "elbow_L"), 90), deg(m, "elbow_L")?.toFixed(1));
check("cánh tay buông dọc thân → vai 0°", near(deg(m, "shoulder_L"), 0), deg(m, "shoulder_L")?.toFixed(1));
p = person({ right_shoulder: [100, 100], right_elbow: [100, 200], right_wrist: [100, 300] });
check("tay duỗi thẳng → 180°", near(deg(measure([p], [], ["elbow_R"]), "elbow_R"), 180));
p = person({ left_shoulder: [100, 100], left_elbow: [100, 200], left_wrist: [200, 200, 0.2] });
check("cổ tay dưới ngưỡng tin cậy → không ra số", measure([p], [], ["elbow_L"], 0.5).length === 0);
// neck: shoulders' midpoint to ears' midpoint, against straight up
p = person({ left_shoulder: [80, 200], right_shoulder: [120, 200], left_ear: [90, 100], right_ear: [110, 100] });
check("đầu thẳng đứng → 0°", near(deg(measure([p], [], ["neck"]), "neck"), 0));
p = person({ left_shoulder: [80, 200], right_shoulder: [120, 200], left_ear: [200, 100] }); // one ear seen, head forward: base (100, 200) → ear (200, 100) = 45°
check("chỉ thấy một tai, đầu đưa ra trước → 45°", near(deg(measure([p], [], ["neck"]), "neck"), 45, 0.6), deg(measure([p], [], ["neck"]), "neck")?.toFixed(1));

// a hand: wrist at (300, 300), straight fingers pointing up, except the index bent 90° at its middle joint
const hand = (dx = 0) => {
  const pts = HAND21_NAMES.map((n, k) => [300 + dx + (k % 5) * 3, 300 - Math.floor(k / 1) * 5]);
  const I = Object.fromEntries(HAND21_NAMES.map((n, i) => [n, i]));
  pts[I.wrist] = [300 + dx, 300];
  pts[I.middle_finger_mcp] = [300 + dx, 200];
  pts[I.index_finger_mcp] = [280 + dx, 200];
  pts[I.index_finger_pip] = [280 + dx, 150];
  pts[I.index_finger_dip] = [330 + dx, 150]; // bent 90° at the pip
  pts[I.index_finger_tip] = [380 + dx, 150]; // straight at the dip
  return { side: "L", sideFrom: "body", pts };
};
m = measure([], [hand()], ["f_index_pip", "f_index_dip"]);
check("ngón trỏ gập vuông ở khớp giữa → 90°", near(deg(m, "f_index_pip"), 90), deg(m, "f_index_pip")?.toFixed(1));
check("đốt đầu thẳng → 180°", near(deg(m, "f_index_dip"), 180));
check("hai bàn tay → mỗi tay một số", measure([], [hand(), hand(400)], ["f_index_pip"]).length === 2);

// wrist: body elbow (300, 400) → hand wrist (300, 300) → middle knuckle (300, 200) = straight 180°
p = person({ left_elbow: [300, 400], left_wrist: [302, 302] });
check("cổ tay thẳng theo cẳng tay → 180°", near(deg(measure([p], [hand()], ["wrist_L"]), "wrist_L"), 180));
check("cổ tay khi không có bàn tay → không ra số", measure([p], [], ["wrist_L"]).length === 0);
check("cổ tay khi bàn tay ở xa cổ tay của thân → không ra số", measure([p], [hand(900)], ["wrist_L"]).length === 0);
check("cổ tay không ghép bàn tay tìm ở chỗ khác trong hình (tay bắt chéo)", measure([p], [{ ...hand(), sideFrom: "mediapipe", side: null }], ["wrist_L"]).length === 0);

// every point name used by an angle exists
const known = new Set([...SKELETONS.coco17.names, ...SKELETONS.mp33.names, ...HAND21_NAMES]);
const missing = ANGLES.flatMap((a) => a.pts.flatMap((n) => (n.startsWith("mid:") ? n.slice(4).split(",") : [n]))).filter((n) => !known.has(n));
check("mọi tên điểm trong registry đều có thật", missing.length === 0, missing.join(", "));
const byFmt = Object.fromEntries(ANGLES.filter((x) => x.formats).map((x) => [x.id, x.formats.join("+")]));
check("mọi số đo thân đo được với ít nhất một model", ANGLES.filter((x) => x.formats).every((x) => x.formats.length > 0));
check("cổ chân chỉ với Holistic (YOLO không có điểm bàn chân); gối, hông với cả hai", byFmt.ankle_L === "mp33" && byFmt.knee_L === "coco17+mp33" && byFmt.hip_R === "coco17+mp33", `cổ chân: ${byFmt.ankle_L}, gối: ${byFmt.knee_L}`);

// left / right only when the head and a shoulder are seen
p = person({ nose: [150, 40], left_shoulder: [100, 100], left_elbow: [100, 200], left_wrist: [200, 200] });
m = measure([p], [], ["elbow_L"]);
check("thấy đầu và vai → ghi bên trái", m.length === 1 && m[0].side === "L");
// a lone forearm (no head, no shoulder): the model puts BOTH wrists and BOTH elbows on the same spots
p = person({ left_elbow: [300, 400], right_elbow: [301, 401], left_wrist: [300, 302], right_wrist: [301, 301] }); // the hand's wrist is at (300, 300)
m = measure([p], [hand(0)], ["wrist_R"]);
check("chỉ có cẳng tay, chọn cổ tay phải → một số, không rõ bên (không bịa bên)", m.length === 1 && m[0].side === null, m.map((x) => `${x.id}:${x.side}`).join(" "));
p = person({ left_shoulder: [100, 100], left_elbow: [100, 200], left_wrist: [200, 200] }); // model called it "left", no head
m = measure([p], [], ["elbow_R"]);
check("chọn khuỷu phải, model gọi tay đó là trái, không thấy đầu → vẫn đo, không rõ bên", m.length === 1 && m[0].side === null && near(m[0].deg, 90));
m = measure([], [{ side: null, pts: hand().pts }], ["f_index_pip"]);
check("bàn tay không rõ bên → số đo ngón không rõ bên", m.length === 1 && m[0].side === null);

// legs
p = person({ left_shoulder: [100, 0], left_hip: [100, 100], left_knee: [200, 100], left_ankle: [200, 200] }); // sitting upright, shin down
m = measure([p], [], ["hip_L", "knee_L", "ankle_L"]);
check("ngồi thẳng: hông 90°, gối 90°", near(deg(m, "hip_L"), 90) && near(deg(m, "knee_L"), 90), `${deg(m, "hip_L")?.toFixed(1)}°, ${deg(m, "knee_L")?.toFixed(1)}°`);
check("cổ chân với YOLO → không ra số (không bịa)", deg(m, "ankle_L") === undefined);
const mp = (pts) => ({ fmt: "mp33", kpts: SKELETONS.mp33.names.map((n) => (pts[n] ? [...pts[n], 0.9] : [0, 0, 0])) });
m = measure([mp({ left_knee: [200, 100], left_ankle: [200, 200], left_foot_index: [260, 200] })], [], ["ankle_L"]);
check("cổ chân với Holistic, bàn chân vuông góc ống chân → 90°", near(deg(m, "ankle_L"), 90), deg(m, "ankle_L")?.toFixed(1));

process.exit(results.every(Boolean) ? 0 : 1);
