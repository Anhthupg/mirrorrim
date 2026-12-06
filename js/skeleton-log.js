// The raw skeleton file of a recording (JSON Lines, ".jsonl"): line 1 = a header that explains every field (point
// names come from skeletons.js, never typed here), then ONE line per detected frame of a view.
// RAW on purpose: it holds what the live overlay saw, at the live rate (the views on screen share the detector,
// about 5–8 frames per second each). Research numbers are computed again after the session from the clean videos.
import { SKELETONS, HAND21_NAMES } from "./skeletons.js";
import { PAGE_OPENED } from "./clock.js";
import { APP } from "./brand.js";
import * as folder from "./folder.js";

const r1 = (x) => Math.round(x * 10) / 10; // 0.1 pixel
const r3 = (x) => (x == null ? null : Math.round(x * 1000) / 1000);

export function header(stamp) {
  return {
    type: "header",
    app: APP.name,
    recording: stamp,
    page_opened: PAGE_OPENED,
    raw: true,
    note: {
      vi: "BẢN THÔ: khung xương mà lớp vẽ trực tiếp đã thấy, ở tốc độ trực tiếp (các góc đang hiện chia nhau một model, "
        + "mỗi góc khoảng 5–8 khung/giây). Chỉ có các góc đang hiện trên màn hình (màn hình tắt thì vẫn tính). "
        + "Số liệu nghiên cứu tính lại sau buổi trên video sạch của từng góc.",
      en: "RAW: the skeletons the live overlay saw, at the live rate (the views on screen share one model, about "
        + "5–8 frames per second each). Only views shown on screen (still computed while the screen is turned off). "
        + "Research numbers are computed again after the session from each view's clean video.",
    },
    clock: {
      vi: "ms = mili giây từ lúc mở trang, cùng đồng hồ với nhật ký (_log.json) và start_ms của mọi file ghi; giờ thật = "
        + "page_opened + ms. ms là lúc khung hình được lấy từ video để nhận diện (chưa trừ độ trễ camera → màn hình).",
      en: "ms = milliseconds since the page opened, the same clock as the event log (_log.json) and every recorded "
        + "file's start_ms; wall time = page_opened + ms. ms is when the frame was taken from the video for detection "
        + "(camera-to-screen delay not subtracted).",
    },
    coordinates: {
      vi: "Điểm ảnh của hình gốc camera (w × h ở mỗi dòng), gốc ở góc trên bên trái, KHÔNG lật gương (dù góc đó hiện lật).",
      en: "Pixels of the camera's own picture (w × h on each line), origin top-left, NOT mirrored (even if the view is shown mirrored).",
    },
    fields: {
      ms: { vi: "giờ, xem clock", en: "time, see clock" },
      view: { vi: "số góc 1–4", en: "view number 1–4" },
      camera: { vi: "tên nguồn như trong app", en: "source name as shown in the app" },
      det: { vi: "mã model (js/detectors.js)", en: "detector id (js/detectors.js)" },
      model: { vi: "model và nơi chạy (WebGPU, WASM, GPU, CPU)", en: "model and where it ran (WebGPU, WASM, GPU, CPU)" },
      w: { vi: "bề rộng hình gốc", en: "camera picture width" },
      h: { vi: "bề cao hình gốc", en: "camera picture height" },
      people: {
        vi: "[] = có tìm mà không thấy ai; nhiều nhất 1 người (người lớn nhất trong khung)",
        en: "[] = searched, nobody found; at most 1 person (the largest in the picture)",
      },
      "people[].fmt": { vi: "định dạng điểm, tên điểm ở formats", en: "point format; point names in formats" },
      "people[].kpts": {
        vi: "[x, y, độ tin cậy] cho mỗi điểm theo thứ tự formats[fmt]; độ tin cậy 0–1 như model báo (YOLO: điểm "
          + "khớp; Holistic: visibility). Giữ cả điểm dưới ngưỡng hiển thị.",
        en: "[x, y, confidence] per point in the order of formats[fmt]; confidence 0–1 as the model reports (YOLO: "
          + "keypoint score; Holistic: visibility). Points below the on-screen threshold are kept too.",
      },
      hands: {
        vi: "null = khung này không tìm bàn tay (bàn tay đang tắt, hoặc YOLO + bàn tay chỉ tìm cách một khung); "
          + "[] = có tìm mà không thấy",
        en: "null = hands not searched on this frame (hands off, or YOLO + hands searches every 2nd frame of a view); "
          + "[] = searched, none found",
      },
      "hands[].side": { vi: "L = trái, R = phải (của người chơi)", en: "L = left, R = right (the player's)" },
      "hands[].side_from": {
        vi: "body = theo cổ tay của thân nơi tìm thấy tay; holistic = tay trái/phải của chính Holistic; mediapipe = "
          + "nhãn của MediaPipe khi không có thân (tài liệu MediaPipe không nhất quán với hình không lật: đối chiếu video); "
          + "tracked = cùng bàn tay với lần tìm trước ở góc này nên giữ bên cũ (nhãn MediaPipe tự đổi qua lại). "
          + "label = nhãn gốc MediaPipe trả về ở khung này.",
        en: "body = from the body's wrist where the hand was found; holistic = Holistic's own left/right hand; mediapipe "
          + "= MediaPipe's label when there is no body (its documentation is not consistent about un-mirrored pictures: "
          + "check against the video); tracked = the same hand as at the last search of this view, so it keeps that side "
          + "(MediaPipe's label flips). label = the raw label MediaPipe returned on this frame.",
      },
      "hands[].score": { vi: "độ tin cậy bàn tay 0–1 của MediaPipe (null nếu model không cho)", en: "MediaPipe's hand confidence 0–1 (null if the model gives none)" },
      "hands[].pts": { vi: "[x, y] cho mỗi điểm theo thứ tự hand21", en: "[x, y] per point in the order of hand21" },
    },
    formats: Object.fromEntries(Object.entries(SKELETONS).map(([id, f]) => [id, f.names])),
    hand21: HAND21_NAMES,
  };
}

// One line from one pose result (pose.js onResult) and the camera's display name.
export function line(r, camera) {
  return {
    ms: r.ms,
    view: r.i + 1,
    camera,
    det: r.det,
    model: r.model,
    w: r.w,
    h: r.h,
    people: r.people.map((p) => ({ fmt: p.fmt, kpts: p.kpts.map(([x, y, c]) => [r1(x), r1(y), r3(c)]) })),
    hands: r.handsSearched
      ? r.hands.map((h) => ({
        side: h.side, side_from: h.sideFrom, ...(h.label !== undefined ? { label: h.label } : {}), score: r3(h.score),
        pts: h.pts.map(([x, y]) => [r1(x), r1(y)]),
      }))
      : null,
  };
}

// A file that takes lines and writes them to disk once a second (Chrome keeps them in "<name>.crswap" until close).
// A write that fails (disk full, folder removed) stops the file and is reported by close() as `error`.
export function writer(name, head) {
  let buf = [JSON.stringify(head)];
  let lines = 0;
  let w = null;
  let error = null;
  let chain = folder.open(name).then((x) => { w = x; }, (e) => { error = e; });
  const flush = () => {
    if (buf.length && !error) {
      const text = buf.join("\n") + "\n";
      buf = [];
      chain = chain.then(() => w?.write(text)).catch((e) => { error = e; });
    }
    return chain;
  };
  const timer = setInterval(flush, 1000);
  return {
    name,
    add(obj) {
      buf.push(JSON.stringify(obj));
      lines += 1;
    },
    async close() {
      clearInterval(timer);
      await flush();
      try { await w?.close(); } catch (e) { error ||= e; }
      return { lines, error: error ? error.name || String(error) : null };
    },
  };
}
