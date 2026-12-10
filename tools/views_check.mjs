#!/usr/bin/env node
// Which views take room on the stage (js/layouts.js activeSlots), checked in a headless Chrome with ONE fake camera:
//   1 a camera only remembered from an earlier visit (saved in the settings) and not plugged in takes NO room; its
//     view's menu says it is not plugged in (9/12/2026: «sao 1 camera mà vẫn 2 ô?»)
//   2 a camera unplugged DURING the session keeps its place, with its name and a message on the view
//   3 plugged in again: the picture is back, the message gone
// Unplugging is played by telling the app the device list changed (the same action a real "devicechange" leads to).
//
//   node tools/views_check.mjs [url, default http://127.0.0.1:8770/]
import { launch, checker, sleep, LIB } from "./cdp.mjs";

const URL0 = process.argv[2] || "http://127.0.0.1:8770/";
const { check, failed } = checker();
const { ev, logs, done } = await launch({ port: 9344, cameras: 1, folder: "views" });

const url = new URL(URL0);
url.search = "?reset=1&auto=1";
await ev(`location.href = ${JSON.stringify(url.href)}`);
await sleep(5000);
const tiles = () => ev(`[...document.querySelectorAll(".tile")].filter((t) => !t.hidden).length`);
check("1 camera giả: 1 ô", (await tiles()) === 1);

// a second camera remembered from an earlier visit, not plugged in now
const KEY = "mirrorrim.v1";
await ev(`(() => { const s = JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}) || "{}"); s.slots[1] = "ghost-camera-from-last-time"; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(s)); })()`);
await ev(`location.href = ${JSON.stringify(new URL(URL0).href)}`);
await sleep(5000);
const st2 = await ev(`document.querySelectorAll(".slot .st")[1]?.textContent || ""`);
check("camera chỉ nhớ từ lần trước, không cắm: không chiếm ô", (await tiles()) === 1, `${await tiles()} ô`);
check("menu góc 2 nói camera chưa cắm", /không thấy \(chưa cắm\?\)|not plugged in/.test(st2), st2);
// the view's list shows the remembered camera as chosen (not "(not used)"), and "(not used)" really drops it
const selText = await ev(`(() => { const s = document.querySelectorAll(".slot select.camsel")[1]; return s.options[s.selectedIndex].textContent; })()`);
check("danh sách góc 2 hiện camera đã nhớ (không phải \"(không dùng)\")", /nhớ từ lần trước/.test(selText), selText);
await ev(`(() => { const s = document.querySelectorAll(".slot select.camsel")[1]; s.value = ""; s.dispatchEvent(new Event("change")); })()`);
await sleep(500);
const st2b = await ev(`document.querySelectorAll(".slot .st")[1]?.textContent || ""`);
check("chọn \"(không dùng)\": góc 2 bỏ hẳn, menu hết báo", st2b === "" && (await ev(`JSON.parse(localStorage.getItem("mirrorrim.v1")).slots[1]`)) === null, st2b);

// unplugged during the session: the device list loses it
const name = await ev(`document.querySelector(".tile .cap span")?.textContent || ""`);
await ev(`import("./js/store.js").then((m) => { m.dispatch({ type: "devices", devices: [] }); })`);
await sleep(800);
const miss = await ev(`(() => { const m = document.querySelector(".tile .miss"); return m && !m.hidden ? m.textContent : ""; })()`);
check("rút giữa buổi: ô giữ chỗ", (await tiles()) === 1);
check("rút giữa buổi: trên ô ghi tên camera và cách bỏ góc", miss.includes(name) && /Góc 1: không thấy/.test(miss) && /không dùng/.test(miss), miss);
const sel1 = await ev(`(() => { const s = document.querySelectorAll(".slot select.camsel")[0]; return s.options[s.selectedIndex].textContent; })()`);
check("rút giữa buổi: danh sách góc 1 vẫn chọn camera đó, ghi không thấy", sel1.includes(name) && /không thấy/.test(sel1), sel1);
check("rút giữa buổi: tên vẫn ở nhãn của ô", (await ev(`document.querySelector(".tile .cap span")?.textContent || ""`)) === name, name);

// plugged in again
await ev(`navigator.mediaDevices.dispatchEvent(new Event("devicechange"))`);
await sleep(2500);
const missAfter = await ev(`(() => { const m = document.querySelector(".tile .miss"); return !!m && !m.hidden; })()`);
check("cắm lại: hết chữ báo, hình về", !missAfter && (await ev(`document.querySelector(".tile video").videoWidth > 0`)));

const bad = logs.filter((l) => /^\[(error|exception|warning)\]/.test(l) && !LIB.test(l));
check("console sạch", bad.length === 0, bad.slice(0, 3).join(" | "));
console.log(`\n${failed() ? "CÓ TRƯỢT" : "Tất cả đạt"}`);
await done(failed() ? 1 : 0);
