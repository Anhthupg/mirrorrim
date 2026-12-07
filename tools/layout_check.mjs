#!/usr/bin/env node
// Checks the grid of js/layouts.js both ways, in Node (no browser):
//   two views lie along the stage's long side (side by side when wide, stacked when tall), as in Final Cut Pro
//   three / four views keep "largest pictures"; "row" is one row; one view fills the stage
//   node tools/layout_check.mjs     → ĐẠT / TRƯỢT, exit code 1 if any fails
import { arrange } from "../js/layouts.js";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "ĐẠT  " : "TRƯỢT"} ${name}${detail ? " · " + detail : ""}`); };
const g = (layout, act, fit) => arrange(layout, act, act[0], fit);
const W169 = 16 / 9;

let a = g("grid", [0, 1], { W: 1284, H: 1000, aspect: W169 }); // laptop, menu open (stacking would be larger here)
check("2 góc, khung ngang (laptop mở menu) → cạnh nhau", a.cols === "repeat(2, 1fr)" && a.rows === "repeat(1, 1fr)", `${a.cols} / ${a.rows}`);
a = g("grid", [0, 1], { W: 1920, H: 1080, aspect: W169 }); // TV
check("2 góc, TV 16:9 → cạnh nhau", a.cols === "repeat(2, 1fr)", a.cols);
a = g("grid", [0, 3], { W: 820, H: 1180, aspect: W169 }); // iPad upright
check("2 góc, khung dọc (iPad dựng) → trên dưới", a.cols === "repeat(1, 1fr)" && a.rows === "repeat(2, 1fr)" && a.place[0] === "1 / 1 / 2 / 2" && a.place[3] === "2 / 1 / 3 / 2", `${a.cols} / ${a.rows}`);
a = g("grid", [1, 2], null); // before the stage is measured
check("2 góc, chưa đo khung → cạnh nhau", a.cols === "repeat(2, 1fr)");
a = g("grid", [0, 1, 2, 3], { W: 1284, H: 1000, aspect: W169 });
check("4 góc → 2 × 2 (hình to nhất)", a.cols === "repeat(2, 1fr)" && a.rows === "repeat(2, 1fr)", `${a.cols} / ${a.rows}`);
a = g("grid", [0, 1, 2], { W: 3000, H: 600, aspect: W169 });
check("3 góc, khung rất dài → một hàng (hình to nhất)", a.cols === "repeat(3, 1fr)", a.cols);
a = g("row", [0, 1, 2, 3], { W: 820, H: 1180, aspect: W169 });
check("“Một hàng” vẫn là một hàng, kể cả khung dọc", a.cols === "repeat(4, 1fr)");
a = arrange("focus", [0, 1, 2], 1, { W: 1284, H: 1000, aspect: W169 });
check("“Một góc lớn”, khung ngang → góc ghim bên trái, các góc nhỏ thành cột bên phải", a.cols === "3fr 1fr" && a.place[1] === "1 / 1 / 3 / 2" && a.place[0] === "1 / 2 / 2 / 3" && a.place[2] === "2 / 2 / 3 / 3", JSON.stringify(a.place));
a = arrange("focus", [0, 1, 2], 2, { W: 820, H: 1180, aspect: W169 });
check("“Một góc lớn”, khung dọc → góc ghim ở trên, các góc nhỏ thành hàng ở dưới", a.rows === "3fr 1fr" && a.place[2] === "1 / 1 / 2 / 3" && a.place[0] === "2 / 1 / 3 / 2" && a.place[1] === "2 / 2 / 3 / 3", JSON.stringify(a.place));
a = g("grid", [2], { W: 1284, H: 1000, aspect: W169 });
check("1 góc → đầy khung", a.place[2] === "1 / 1 / 2 / 2");
process.exit(results.every(Boolean) ? 0 : 1);
