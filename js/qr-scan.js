// Reads QR codes from one of this computer's cameras with Chrome's own BarcodeDetector (no library): the phone's
// answer code while a phone is being connected. That camera is opened only while a pairing waits for the code, with
// no size asked for (the same camera may be showing in a view: its picture is not changed).
let cur = null; // {id, stream, video, timer, busy}

export const can = () => typeof window.BarcodeDetector === "function";
export const stream = () => cur?.stream || null;

function stop() {
  if (!cur) return;
  clearInterval(cur.timer);
  cur.stream?.getTracks().forEach((tr) => tr.stop());
  cur = null;
}

// Read with this camera (deviceId), or stop (null). onText(raw) for every code seen; onChange() when the preview
// stream appears or goes.
export async function sync(deviceId, onText, onChange) {
  if ((cur?.id ?? null) === (deviceId ?? null)) return;
  const had = !!cur;
  stop();
  if (had) onChange();
  if (!deviceId || !can()) return;
  const me = { id: deviceId, stream: null, video: null, timer: null, busy: false };
  cur = me;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: deviceId } }, audio: false });
    if (cur !== me) return s.getTracks().forEach((tr) => tr.stop());
    me.stream = s;
    me.video = document.createElement("video"); // not put in the page: only read from
    me.video.muted = true;
    me.video.playsInline = true;
    me.video.srcObject = s;
    await me.video.play().catch(() => {});
    const det = new BarcodeDetector({ formats: ["qr_code"] });
    me.timer = setInterval(async () => {
      if (me.busy || !me.video.videoWidth || cur !== me) return;
      me.busy = true;
      try { for (const b of await det.detect(me.video)) onText(b.rawValue); } catch { /* a frame it cannot read */ }
      me.busy = false;
    }, 250);
    onChange();
  } catch {
    if (cur === me) { cur = null; onChange(); } // that camera cannot be opened: pasting still works
  }
}
