// The ONE folder a session saves into (Chrome's File System Access API): recordings, the skeleton file, snapshots
// and the event log end up side by side. Chrome asks for it on the first save (that needs a click or a key press),
// then it is reused until the page is reloaded. Chrome refuses the WHOLE home, Desktop, Documents and Downloads
// folders and system folders ("contains system files"); any folder inside them is fine (Chromium's blocklist,
// chrome_file_system_access_permission_context.cc: kDontBlockChildren). The chooser opens in Movies, which is allowed.
import { APP } from "./brand.js";

let picking = null;

export const canSave = () => typeof window.showDirectoryPicker === "function";

export function folder() {
  picking ||= window.showDirectoryPicker({ id: APP.slug, mode: "readwrite", startIn: "videos" }).catch((e) => { picking = null; throw e; });
  return picking;
}

// "2026-12-06T18-10-02-123Z": one stamp names every file of one recording or one snapshot.
export const stamp = () => new Date().toISOString().replace(/[:.]/g, "-");

// File name = app_stamp_part_part.ext. A camera or microphone name is made safe for file systems (Vietnamese letters
// without their marks: "Điện thoại 2" → "Dien_thoai_2"; other signs → "_") and kept to 40 characters (file names have
// length limits); the full name is always in the event log's file list.
const clean = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  .replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
export const fileName = (st, parts, ext) => [APP.slug, st, ...parts.map(clean)].join("_") + "." + ext;

// If the folder was deleted or moved since it was chosen, the next save asks for a folder again.
export async function open(name) {
  const dir = await folder();
  try {
    return await (await dir.getFileHandle(name, { create: true })).createWritable();
  } catch (e) {
    if (e.name !== "NotFoundError") throw e;
    picking = null;
    throw new DOMException("the chosen folder is gone", "FolderGone");
  }
}

export async function save(name, blob) {
  const w = await open(name);
  await w.write(blob);
  await w.close();
}
