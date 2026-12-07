// Sources that are not cameras plugged into this computer (registry): a shared screen or window, a phone over Wi-Fi.
// Such a source exists only while it is connected: state.extras[id] = {kind, n, label, …}, its id starts with the
// kind's prefix, and media.js holds its stream (with how to close it). A new kind = an entry here (+ its words in
// strings.js); the lists, names, mirroring and the log follow from here.
import { t } from "./strings.js";

export const SOURCE_KINDS = {
  // getDisplayMedia; never mirrored (its text must read)
  screen: { prefix: "screen:", mirror: false, name: (x, L) => `⧉ ${t(`surf_${x.surface}`, L)} ${x.n}` },
  // a phone's camera sent over Wi-Fi (phone-link.js); mirrored like a camera
  phone: { prefix: "phone:", mirror: true, name: (x, L) => `☏ ${t("phone_n", L)} ${x.n}` },
};

export const kindOf = (id) => (typeof id === "string" ? Object.keys(SOURCE_KINDS).find((k) => id.startsWith(SOURCE_KINDS[k].prefix)) ?? null : null);
export const isExtra = (id) => !!kindOf(id);
export const isShare = (id) => kindOf(id) === "screen";
export const isPhone = (id) => kindOf(id) === "phone";
