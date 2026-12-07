// A QR code drawn on a canvas from its text (qrcode-generator, vendored, MIT). Black on white with the quiet zone the
// standard asks for (4 modules), so phone cameras and Chrome's BarcodeDetector read it from a screen.
import { qrcode } from "../vendor/qrcode-generator/qrcode.mjs";

export function qrCanvas(text, px = 280) {
  const q = qrcode(0, "M"); // smallest size that holds the text; M = survives ~15% damage (glare on a screen)
  q.addData(text, "Byte");
  q.make();
  const n = q.getModuleCount();
  const cell = Math.max(2, Math.floor(px / (n + 8)));
  const c = document.createElement("canvas"); // returned to the component that shows it
  c.width = c.height = (n + 8) * cell;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + 4) * cell, (r + 4) * cell, cell, cell);
  c.className = "qr";
  c.setAttribute("role", "img");
  return c;
}
