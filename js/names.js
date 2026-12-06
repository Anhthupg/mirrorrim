// Display names for sources, derived (never stored).
// Cameras: identical webcams often share one label; they are still separate devices (different deviceId),
// so a repeated label gets "#1", "#2"… in device order. An empty label (no permission yet) becomes "Camera N".
// Microphones get the same treatment ("Microphone N" when nameless).
// Shared screens/windows: "⧉ Screen 1", "⧉ Window 2"… from what Chrome says was shared (displaySurface).
import { t } from "./strings.js";

export function displayNames(devices, blank = (n) => `Camera ${n}`) {
  const count = {};
  const seen = {};
  const out = {};
  devices.forEach((d) => {
    const l = d.label.trim();
    count[l] = (count[l] || 0) + 1;
  });
  devices.forEach((d, i) => {
    const l = d.label.trim();
    if (!l) {
      out[d.id] = blank(i + 1);
      return;
    }
    seen[l] = (seen[l] || 0) + 1;
    out[d.id] = count[l] > 1 ? `${l} #${seen[l]}` : l;
  });
  return out;
}

export const isShare = (id) => typeof id === "string" && id.startsWith("screen:");

// Mirroring as shown: a shared screen/window is never mirrored, whatever the view's setting (text must read).
export const shownMirrored = (state, i) => !!state.mirror[i] && !isShare(state.slots[i]);

export const micNames = (state) => displayNames(state.mics, (n) => `${t("mic_n", state.lang)} ${n}`);

export function allNames(state) {
  const out = displayNames(state.devices);
  for (const [id, sh] of Object.entries(state.shares || {})) out[id] = `⧉ ${t(`surf_${sh.kind}`, state.lang)} ${sh.n}`;
  return out;
}
