// The app's name in ONE place. index.html (<title>, boot error) and js/boot-guard.js are plain HTML / classic script
// that run before any module, so they repeat the name and the save keys by hand: change them together with this file.
export const APP = {
  name: "MirrorriM", // reads the same both ways, like a mirror; the "o" in the middle is the mirror line (the lens)
  slug: "mirrorrim", // file names, save key
  source: "https://github.com/Anhthupg/mirrorrim", // the code, open under AGPL-3.0 (LICENSE)
  license: "AGPL-3.0",
  site: "https://anhthuphan.com/mirrorrim/", // where it is published: the phone page is taken from here when this copy runs from a disk (phones need https)
  oldSaveKeys: ["multicam.v1"], // the app was called MultiCam until 5/12/2026: settings saved under that name are moved over once
};

// Which build of the app this page runs: one id for the whole set of files of a deploy, written into the page by
// tools/stamp.mjs (<meta name="build">). Shown in the menu and on the phone page, written into every saved file, and
// compared with a phone's. null = a page without the stamp (or outside a browser): shown as unknown, never guessed.
export const BUILD = globalThis.document?.querySelector?.('meta[name="build"]')?.content || null;
