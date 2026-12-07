// Joint picker: choose which joint angles are measured by clicking the joints on two drawings, a body seen as in a
// mirror (the player's left on the left, in the left-side colour) and a hand. Built ONCE from the registries
// (angles.js: what can be measured; skeletons.js: the bones); update(state) only changes classes, colours and words.
// A chosen joint shows the arc that is measured, drawn the same way as on the video, so the figure IS the legend.
import { el, svg } from "./dom.js";
import { ANGLES, ANGLE_PRESETS } from "./angles.js";
import { SKELETONS, HAND21, HAND21_NAMES } from "./skeletons.js";
import { palette } from "./palettes.js";
import { MAX_VIEWS } from "./layouts.js";
import { t } from "./strings.js";

// Where each point sits on the drawings (their own coordinates).
const BODY = {
  nose: [100, 34], left_eye: [94, 29], right_eye: [106, 29], left_ear: [86, 33], right_ear: [114, 33],
  left_shoulder: [64, 76], right_shoulder: [136, 76], left_elbow: [46, 124], right_elbow: [154, 124],
  left_wrist: [40, 170], right_wrist: [160, 170], left_hip: [82, 162], right_hip: [118, 162],
  left_knee: [78, 214], right_knee: [122, 214], left_ankle: [76, 262], right_ankle: [124, 262],
  left_foot_index: [60, 276], right_foot_index: [140, 276],
};
const BODY_HAND = { L: [34, 192], R: [166, 192] }; // the small hand drawn past each wrist (stands for the hand's knuckles)
const HAND = Object.fromEntries(HAND21_NAMES.map((n, i) => [n, [
  [100, 216], [70, 191], [48, 161], [35, 133], [28, 109], [72, 128], [66, 92], [62, 68], [59, 48], [97, 122], [96, 82],
  [95, 56], [94, 34], [121, 126], [125, 90], [128, 66], [130, 46], [142, 136], [151, 108], [157, 90], [161, 74]][i]]));

const mid = (P, Q) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
const dir = (P, Q) => Math.atan2(Q[1] - P[1], Q[0] - P[0]);

// The figure points of one angle (same names as the registry; the body's "wrist" angle uses the drawn hand).
function figPts(a) {
  return a.pts.map((n) => {
    if (a.fig === "hand") return HAND[n];
    if (n === "wrist") return BODY[`${a.side === "L" ? "left" : "right"}_wrist`];
    if (n === "middle_finger_mcp") return BODY_HAND[a.side];
    if (n.startsWith("mid:")) return mid(...n.slice(4).split(",").map((x) => BODY[x]));
    return BODY[n];
  });
}

// The measured arc on the figure: between the two bones at the joint, or (upright angles) the segment itself.
function arcPath(a, P, r = 15) {
  if (a.kind === "vertical") return `M${P[0][0]},${P[0][1]} L${P[1][0]},${P[1][1]}`;
  const O = P[1];
  const a0 = dir(O, P[0]);
  let d = dir(O, P[2]) - a0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  const S = [O[0] + r * Math.cos(a0), O[1] + r * Math.sin(a0)];
  const E = [O[0] + r * Math.cos(a0 + d), O[1] + r * Math.sin(a0 + d)];
  return `M${S[0].toFixed(1)},${S[1].toFixed(1)} A${r},${r} 0 0 ${d > 0 ? 1 : 0} ${E[0].toFixed(1)},${E[1].toFixed(1)}`;
}

// "left elbow", "index finger · middle joint"
export function angleName(a, L) {
  return a.part === "hand" ? `${t(`fg_${a.finger}`, L)} · ${t(`jl_${a.joint}`, L)}`
    : a.side ? t("ang_named", L, { joint: t(`ang_n_${a.joint}`, L), side: t(`side_${a.side}`, L) }) : t(`ang_n_${a.joint}`, L);
}

export function buildJointPicker({ dispatch, getState }) {
  const body = SKELETONS.mp33; // the richest body format: its lines include the feet
  const bones = (lines, names, at) => lines.filter(([a, b]) => at[names[a]] && at[names[b]])
    .map(([a, b]) => svg("line", { class: "bone", x1: at[names[a]][0], y1: at[names[a]][1], x2: at[names[b]][0], y2: at[names[b]][1] }));
  const sideLabels = ["L", "R"].map((s) => svg("text", { class: `sideword ${s}`, x: s === "L" ? 30 : 170, y: 296, "text-anchor": "middle" }));

  const joints = ANGLES.map((a) => {
    const P = figPts(a);
    const at = a.kind === "vertical" ? mid(P[0], P[1]) : P[1];
    const arc = svg("path", { class: "arc", d: arcPath(a, P) });
    const dot = svg("circle", { class: "dot", cx: at[0], cy: at[1], r: a.fig === "hand" ? 6.5 : 8 });
    const tip = svg("title");
    const g = svg("g", { class: `jt ${a.side ? a.side : "mid"}${a.formats && !a.formats.includes("coco17") ? " holistic" : ""}`, role: "button", tabindex: "0",
      onclick: () => dispatch({ type: "angleSel", id: a.id }),
      onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dispatch({ type: "angleSel", id: a.id }); } } },
    svg("circle", { class: "hit", cx: at[0], cy: at[1], r: a.fig === "hand" ? 11 : 15 }), arc, dot, tip);
    return { a, g, arc, dot, tip };
  });

  const bodyFig = svg("svg", { class: "fig", viewBox: "0 0 200 298", role: "group" },
    svg("circle", { class: "head", cx: 100, cy: 30, r: 17 }),
    svg("line", { class: "bone", x1: 100, y1: 47, x2: 100, y2: 76 }),
    svg("line", { class: "bone", x1: 100, y1: 76, x2: 100, y2: 162 }),
    ...bones(body.lines.filter(([a, b]) => ![a, b].some((k) => /nose|eye|ear/.test(body.names[k]))), body.names, BODY), // the head is the circle
    ...["L", "R"].flatMap((s) => [
      svg("line", { class: "bone", x1: BODY[`${s === "L" ? "left" : "right"}_wrist`][0], y1: 170, x2: BODY_HAND[s][0], y2: BODY_HAND[s][1] }),
      svg("circle", { class: "palm", cx: BODY_HAND[s][0], cy: BODY_HAND[s][1], r: 7 }),
    ]),
    ...sideLabels,
    ...joints.filter((j) => j.a.fig === "body").map((j) => j.g));
  const palm = ["wrist", "thumb_cmc", "index_finger_mcp", "middle_finger_mcp", "ring_finger_mcp", "pinky_mcp"].map((n) => HAND[n].join(",")).join(" ");
  const handFig = svg("svg", { class: "fig", viewBox: "0 0 200 232", role: "group" },
    svg("polygon", { class: "palmfill", points: palm }),
    ...bones(HAND21, HAND21_NAMES, HAND),
    ...joints.filter((j) => j.a.fig === "hand").map((j) => j.g));

  const toggle = el("button", { onclick: () => dispatch({ type: "angles", on: !getState().anglesOn }) });
  const howTo = el("p", { class: "small muted" });
  const capBody = el("figcaption");
  const capHand = el("figcaption");
  const presets = ANGLE_PRESETS.map((P) => el("button", { class: "mini", onclick: () => dispatch({ type: "angleSel", ids: P.ids }) }));
  const viewsWord = el("span", { class: "small muted" });
  const viewChips = Array.from({ length: MAX_VIEWS }, (_, i) => el("button", { class: "chip", onclick: () => dispatch({ type: "angleView", i }) }, String(i + 1)));
  const chosen = el("p", { class: "small" });
  const note = el("p", { class: "small muted secnote" }); // the long explanation, behind an ⓘ (opens in place)
  note.hidden = true;
  const ibtn = el("button", { class: "ibtn", "aria-expanded": "false", onclick: () => {
    note.hidden = !note.hidden;
    ibtn.classList.toggle("on", !note.hidden);
    ibtn.setAttribute("aria-expanded", String(!note.hidden));
  } }, "ⓘ");
  const root = el("div", { class: "jp" },
    toggle, howTo,
    el("div", { class: "figs" }, el("figure", {}, bodyFig, capBody), el("figure", {}, handFig, capHand)),
    el("div", { class: "seg" }, ...presets),
    el("div", { class: "chips" }, viewsWord, ...viewChips),
    el("div", { class: "sublabel" }, chosen, ibtn), note);

  function update(s) {
    const L = s.lang;
    const pal = palette(s.palette);
    root.classList.toggle("off", !s.anglesOn);
    root.style.setProperty("--jp-left", pal.left); // side colours follow the skeleton colours on the video
    root.style.setProperty("--jp-right", pal.right);
    toggle.textContent = t(s.anglesOn ? "ang_off" : "ang_on", L);
    toggle.classList.toggle("on", s.anglesOn);
    howTo.textContent = t("ang_pick", L);
    capBody.textContent = t("ang_fig_body", L);
    capHand.textContent = t("ang_fig_hand", L);
    sideLabels.forEach((x, k) => { x.textContent = t(k ? "side_R" : "side_L", L); });
    for (const j of joints) {
      const on = s.angleSel.includes(j.a.id);
      j.g.classList.toggle("on", on);
      j.g.setAttribute("aria-pressed", String(on));
      j.tip.textContent = angleName(j.a, L) + (j.a.formats && !j.a.formats.includes(s.detector === "yolo" ? "coco17" : "mp33") ? ` ${t("ang_only_holistic", L)}` : "");
    }
    ANGLE_PRESETS.forEach((P, k) => { presets[k].textContent = t(P.key, L); });
    viewsWord.textContent = t("ang_views", L);
    viewChips.forEach((c, i) => {
      c.classList.toggle("on", s.angleViews[i]);
      c.hidden = !s.slots[i];
    });
    const fmt = s.detector === "yolo" ? "coco17" : "mp33"; // an angle the chosen model cannot measure is marked
    const names = ANGLES.filter((a) => s.angleSel.includes(a.id))
      .map((a) => angleName(a, L) + (a.formats && !a.formats.includes(fmt) ? ` ${t("ang_only_holistic", L)}` : ""));
    chosen.textContent = names.length ? t("ang_chosen", L, { n: names.length, list: names.join(", ") }) : t("ang_chosen_none", L);
    note.textContent = t("ang_note", L);
  }

  return { el: root, update };
}
