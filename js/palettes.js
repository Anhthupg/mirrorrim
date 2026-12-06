// Skeleton colour registry: what the "Skeleton colours" buttons offer. The overlay draws from here only.
// Every palette keeps the player's LEFT side one colour and the RIGHT side another (mid = nose / face / spine joins),
// and draws an outline under each line and dot so it stays visible on any background.
// A new palette = a new entry here + its name in strings.js. (Colours of the skeleton only: the camera picture
// itself is never recoloured.)
export const PALETTES = [
  // the logo's colours (default)
  { id: "logo", key: "pal_logo", left: "#00d0ff", right: "#ff9f1c", mid: "#ffffff", outline: "rgba(0,0,0,0.7)", halo: 1.6 },
  // high contrast for clothes in the logo's blue or orange: lemon yellow / magenta, solid black outline, thicker
  { id: "contrast", key: "pal_contrast", left: "#ffee00", right: "#ff2bd6", mid: "#ffffff", outline: "#000000", halo: 2.4 },
  // for light backgrounds and white or pale clothes: deep blue / deep red with a white outline
  { id: "dark", key: "pal_dark", left: "#0038e0", right: "#d00000", mid: "#101010", outline: "rgba(255,255,255,0.92)", halo: 2.0 },
];

export const palette = (id) => PALETTES.find((p) => p.id === id) || PALETTES[0];
