// The "connect a phone" box (inside the card of the view being connected). Built ONCE; update(state) only changes
// texts, values and hidden flags; the QR code is redrawn only when its address changes. What it shows follows
// state.pairing (phone-link.js writes it): the QR code for the phone, the steps, how the phone's answer is read (a
// camera of this computer, or pasted), and what went wrong in words.
import { el } from "./dom.js";
import { t } from "./strings.js";
import { qrCanvas } from "./qr.js";
import { allNames } from "./names.js";

const STEPS = ["pair_s1", "pair_s2", "pair_s3"];

export function buildPhonePair({ dispatch, getState, onAnswer, onCancel, onRetry, getScanStream, canScan }) {
  const head = el("h3");
  const items = STEPS.map(() => el("li"));
  const qrBox = el("div", { class: "qrbox" });
  const local = el("p", { class: "small muted" });
  const line = el("p", { class: "small pairst" });
  const scanLabel = el("span");
  const scanSel = el("select", { onchange: () => dispatch({ type: "pairScan", id: scanSel.value || null }) });
  const scanRow = el("label", { class: "ctl" }, scanLabel, scanSel);
  const preview = el("video", { class: "scanprev", autoplay: "", playsinline: "" });
  preview.muted = true;
  const scanNone = el("p", { class: "small muted" });
  const paste = el("input", { type: "text", class: "paste", spellcheck: "false", autocomplete: "off",
    onkeydown: (e) => { if (e.key === "Enter") onAnswer(paste.value); } });
  const use = el("button", { class: "mini", onclick: () => onAnswer(paste.value) });
  const copy = el("button", { class: "mini", onclick: async () => {
    try { await navigator.clipboard.writeText(getState().pairing?.url || ""); copied = true; update(getState()); } catch { /* not allowed */ }
  } });
  const retry = el("button", { class: "mini", onclick: () => onRetry(getState().pairing.i) });
  const cancel = el("button", { class: "mini", onclick: onCancel });
  const net = el("p", { class: "small muted" });
  const root = el("div", { class: "pair" }, head, el("ol", { class: "steps small" }, ...items), qrBox, local, line,
    scanRow, preview, scanNone, el("div", { class: "pasterow" }, paste, use), el("div", { class: "rowr" }, copy, retry, cancel), net);

  let qrFor = null;
  let devKey = "";
  let copied = false;

  function update(s) {
    const P = s.pairing;
    root.hidden = !P;
    if (!P) { // nothing left from the last phone: its code is used up
      copied = false;
      qrFor = null;
      qrBox.replaceChildren();
      paste.value = "";
      return;
    }
    const L = s.lang;
    const waiting = P.step === "wait";
    head.textContent = t("pair_head", L, { n: P.i + 1 });
    items.forEach((x, k) => { x.textContent = t(STEPS[k], L); });
    if (P.url !== qrFor) {
      qrFor = P.url;
      copied = false;
      qrBox.replaceChildren(...(P.url ? [qrCanvas(P.url, 260)] : []));
    }
    qrBox.hidden = !P.url || !waiting;
    local.textContent = P.local ? t("pair_local", L, { url: P.local }) : "";
    local.hidden = !P.local || !waiting;
    const stepText = t(`pair_${P.step === "error" ? "cancel" : P.step}`, L);
    const why = P.err ? (t(`err_${P.err}`, L) !== `err_${P.err}` ? t(`err_${P.err}`, L) : P.err) : "";
    line.textContent = P.step === "error" ? `${t("error", L)}: ${why}` : why ? `${stepText} · ${t("error", L)}: ${why}` : stepText;
    line.className = "small pairst" + (P.err ? " bad" : "");

    const names = allNames(s);
    const key = L + "|" + s.devices.map((d) => d.id + d.label).join("|");
    if (key !== devKey) {
      devKey = key;
      scanSel.replaceChildren(el("option", { value: "" }, t("pair_scan_off", L)), ...s.devices.map((d) => el("option", { value: d.id }, names[d.id])));
    }
    scanSel.value = P.scan || "";
    scanLabel.textContent = t("pair_scan_with", L);
    scanRow.hidden = !canScan() || !waiting;
    const st = getScanStream();
    if (preview.srcObject !== st) preview.srcObject = st;
    preview.hidden = !st || !waiting;
    scanNone.textContent = t("pair_scan_none", L);
    scanNone.hidden = canScan() || !waiting;
    paste.placeholder = t("pair_paste", L);
    paste.parentElement.hidden = !waiting;
    use.textContent = t("pair_use", L);
    copy.textContent = copied ? t("pair_copied", L) : t("pair_copy_link", L);
    copy.hidden = !waiting;
    retry.textContent = t("pair_retry", L);
    retry.hidden = P.step !== "error";
    cancel.textContent = t("pair_cancel", L);
    net.textContent = t("pair_net", L);
  }

  return { el: root, update };
}
