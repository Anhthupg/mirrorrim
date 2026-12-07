// Display names for sources, derived (never stored).
// Cameras: identical webcams often share one label; they are still separate devices (different deviceId),
// so a repeated label gets "#1", "#2"… in device order. An empty label (no permission yet) becomes "Camera N".
// Microphones get the same treatment ("Microphone N" when nameless).
// Other sources (sources.js registry): a shared screen "⧉ Screen 1", a phone "☏ Phone 2", named by their kind.
import { t } from "./strings.js";
import { SOURCE_KINDS, kindOf } from "./sources.js";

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

export { isShare, isExtra, isPhone } from "./sources.js";

// Mirroring as shown: a kind that is never mirrored (a shared screen: its text must read) ignores the view's setting.
export const shownMirrored = (state, i) => !!state.mirror[i] && (SOURCE_KINDS[kindOf(state.slots[i])]?.mirror ?? true);

export const micNames = (state) => displayNames(state.mics, (n) => `${t("mic_n", state.lang)} ${n}`);

export function allNames(state) {
  const out = displayNames(state.devices);
  for (const [id, x] of Object.entries(state.extras || {})) out[id] = SOURCE_KINDS[x.kind].name(x, state.lang);
  return out;
}
