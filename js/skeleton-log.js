// The raw skeleton file of a recording (JSON Lines, ".jsonl"): line 1 = a header that explains every field (point
// names come from skeletons.js, never typed here), then ONE line per detected frame of a view.
// RAW on purpose: it holds what the live overlay saw, at the live rate (the views on screen share the detector,
// about 5–8 frames per second each). Research numbers are computed again after the session from the clean videos.
import { SKELETONS, HAND21_NAMES } from "./skeletons.js";
import { PAGE_OPENED } from "./clock.js";
import { APP, BUILD } from "./brand.js";
import * as folder from "./folder.js";

const r1 = (x) => Math.round(x * 10) / 10; // 0.1 pixel
const r3 = (x) => (x == null ? null : Math.round(x * 1000) / 1000);

export function header(stamp) {
  return {
    type: "header",
    app: APP.name,
    build: BUILD, // which build of the app wrote this file (tools/stamp.mjs; the menu shows it at the bottom)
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
      "people[].side": {
        vi: "Tên điểm left_/right_ là cách model gọi. Khi model KHÔNG thấy đầu và ít nhất một vai (ví dụ chỉ thấy cẳng tay), "
          + "trái/phải đó chỉ là đoán: app vẽ màu trung tính và coi là không biết bên (js/skeletons.js sideKnown). "
          + "Điểm vẫn ghi nguyên như model trả về.",
        en: "Point names left_/right_ are the model's naming. When the model does NOT see the head and at least one "
          + "shoulder (e.g. only a forearm), that left/right is a guess: the app draws it in the neutral colour and treats "
          + "the side as unknown (js/skeletons.js sideKnown). Points are kept exactly as the model gave them.",
      },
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
      "hands[].side": {
        vi: "L = trái, R = phải (của người chơi) CHỈ KHI biết được; null = không biết bên (không đoán)",
        en: "L = left, R = right (the player's) ONLY WHEN known; null = side not known (never guessed)",
      },
      "hands[].side_from": {
        vi: "body = tìm thấy ở cổ tay của thân (chỉ biết bên khi thân có thấy đầu và một vai); holistic = tay trái/phải "
          + "của chính Holistic (cũng chỉ biết bên khi thân có thấy đầu và một vai); mediapipe = không có thân nên không biết bên. label = nhãn trái/phải MediaPipe tự đoán "
          + "từ hình bàn tay, giữ để đối chiếu (tools/handedness_check.mjs), KHÔNG dùng làm bên (nó đổi qua lại giữa các khung). Cùng một bàn tay tìm ra hai lần (cổ "
          + "tay cách nhau dưới 1/3 bàn tay) chỉ giữ một.",
        en: "body = found at a body wrist (side known only if that body shows the head and a shoulder); holistic = "
          + "Holistic's own left/right hand (also known only if the body shows the head and a shoulder); mediapipe = no body, so the side is not known. label = MediaPipe's own "
          + "left/right guess from the hand's look, kept for comparison (tools/handedness_check.mjs), NEVER used as the side (it flips between frames). The same hand found "
          + "twice (wrists less than a third of a hand apart) is kept once.",
      },
      "hands[].score": {
        vi: "xác suất MediaPipe gán cho nhãn trái/phải của chính nó (label), 0,5–1; KHÔNG phải độ tin cậy có bàn tay. null: model không cho (Holistic)",
        en: "MediaPipe's probability for its own left/right label, 0.5–1; NOT a hand-detection confidence. null: the model gives none (Holistic)",
      },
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
