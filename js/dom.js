// Small DOM helpers shared by the components. No state here.
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

// Same for SVG (drawings built from data: the joint picker's figures).
const SVG_NS = "http://www.w3.org/2000/svg";
export function svg(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

// A labelled slider: dragging calls preview(v) (not logged), releasing calls commit(v) (logged).
// set(v) never moves the knob while the user is dragging it.
export function slider({ min, max, step, fmt = String, preview, commit }) {
  const label = el("span");
  const input = el("input", { type: "range", min, max, step });
  const out = el("output");
  input.addEventListener("input", () => { out.textContent = fmt(Number(input.value)); preview?.(Number(input.value)); });
  input.addEventListener("change", () => commit(Number(input.value)));
  return {
    label,
    input,
    row: el("label", { class: "ctl" }, label, input, out),
    set(v) {
      if (document.activeElement !== input) input.value = v;
      out.textContent = fmt(v);
    },
  };
}

export const clock = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
