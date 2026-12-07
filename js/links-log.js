// The links file (…_links.jsonl): how each phone's picture actually arrived, once a second while recording, from the
// browser's own counters (phone-link.js). A phone's video comes over a network: when the Wi-Fi is busy the phone
// sends a smaller picture or fewer frames by itself, and frames arrive later. That is data, written down, not hidden.
// Line 1 = this header (vi + en); every other line = one phone, one second.
import { APP, BUILD } from "./brand.js";
import { PAGE_OPENED } from "./clock.js";

export function header(stamp) {
  return {
    type: "header",
    app: APP.name,
    build: BUILD, // which build of the app wrote this file (tools/stamp.mjs; the menu shows it at the bottom)
    recording: stamp,
    page_opened: PAGE_OPENED,
    note: {
      vi: "Mỗi dòng: một điện thoại, một giây, số đo của chính trình duyệt về hình ĐÃ TỚI máy này (không phải hình điện thoại quay). ms cùng đồng hồ với nhật ký và mọi file.",
      en: "Each line: one phone, one second, the browser's own counts of the picture that ARRIVED here (not what the phone filmed). ms on the same clock as the log and every file.",
    },
    fields: {
      ms: { vi: "mili giây từ lúc mở trang", en: "milliseconds since the page opened" },
      view: { vi: "góc đang hiện điện thoại này (null: không góc nào)", en: "view showing this phone (null: none)" },
      phone: { vi: "số điện thoại, như trong tên “☏ Điện thoại N”", en: "phone number, as in the name “☏ Phone N”" },
      codec: { vi: "cách nén hình (H264, VP8…)", en: "video codec (H264, VP8…)" },
      "w, h": { vi: "kích thước hình tới (điện thoại tự hạ khi mạng bận)", en: "size of the picture that arrived (the phone lowers it when the network is busy)" },
      fps: { vi: "khung/giây tới", en: "frames per second arrived" },
      frames: { vi: "số khung giải nén trong giây này", en: "frames decoded in this second" },
      dropped: { vi: "số khung bỏ trong giây này", en: "frames dropped in this second" },
      freezes: { vi: "số lần hình đứng, cộng dồn từ lúc nối", en: "picture freezes, counted since connecting" },
      kbps: { vi: "kilobit/giây nhận được", en: "kilobits per second received" },
      jitter_buffer_ms: {
        vi: "khung chờ trong bộ đệm bao lâu (trung bình giây này). Là một phần của độ trễ, không phải toàn bộ: thời gian quay, nén và đi trên mạng không đo được ở đây",
        en: "how long frames waited in the buffer (mean of this second). Part of the delay, not all of it: capture, encoding and travel time are not measurable here",
      },
      rtt_ms: { vi: "thời gian đi-về của mạng giữa hai máy (trình duyệt đo)", en: "network round trip between the two devices (measured by the browser)" },
      ping_ms: { vi: "đi-về của một tin nhắn qua kênh dữ liệu", en: "round trip of a message over the data channel" },
    },
  };
}
