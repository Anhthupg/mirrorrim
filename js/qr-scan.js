// Reads QR codes with Chrome's own BarcodeDetector (no library): the phone's answer code while a phone is being
// connected. It reads from EVERY view on screen, because people hold the phone up to whichever camera they see
// themselves in (6/12/2026: the code was shown to the laptop's camera, in view 1, while only another camera was being
// read, so nothing happened). One more camera of this computer can be read too, if chosen: needed when every view is a
// phone. That extra camera is opened only while a pairing waits, with no size asked for (if it is also showing in a
// view, its picture is not changed).
let timer = null;
let busy = false;
let det = null;
let cam = null; // the extra camera: {id, stream, video}

export const can = () => typeof window.BarcodeDetector === "function";
export const stream = () => cam?.stream || null;

// active: a pairing is waiting for the phone's code; deviceId: the extra camera (or null); views(): the views' video
// elements on screen; onText(raw) for every code seen; onChange() when the extra camera's preview appears or goes.
export function sync({ active, deviceId, views, onText, onChange }) {
  if (active && !timer && can()) {
    det ||= new BarcodeDetector({ formats: ["qr_code"] });
    timer = setInterval(() => tick(views, onText), 250);
  }
  if (!active && timer) {
    clearInterval(timer);
    timer = null;
  }
  setCam(active && can() ? deviceId : null, onChange);
}

async function tick(views, onText) {
  if (busy) return;
  busy = true;
  try {
    for (const v of [cam?.video, ...views()]) {
      if (!v?.videoWidth) continue;
      try { for (const b of await det.detect(v)) onText(b.rawValue); } catch { /* a frame it cannot read */ }
    }
  } finally {
    busy = false;
  }
}

async function setCam(deviceId, onChange) {
  if ((cam?.id ?? null) === (deviceId ?? null)) return;
  if (cam) {
    cam.stream?.getTracks().forEach((tr) => tr.stop());
    cam = null;
    onChange();
  }
  if (!deviceId) return;
  const me = { id: deviceId, stream: null, video: null };
  cam = me;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: deviceId } }, audio: false });
    if (cam !== me) return s.getTracks().forEach((tr) => tr.stop());
    me.stream = s;
    me.video = document.createElement("video"); // not put in the page: only read from
    me.video.muted = true;
    me.video.playsInline = true;
    me.video.srcObject = s;
    await me.video.play().catch(() => {});
    onChange();
  } catch {
    if (cam === me) { cam = null; onChange(); } // that camera cannot be opened: the views and pasting still work
  }
}
