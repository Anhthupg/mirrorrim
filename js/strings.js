// UI strings registry: every visible word lives here, English and Vietnamese co-equal.
// A new label = a new key here; components only call t(key, lang). No emoji (plain Unicode only).
export const STRINGS = {
  privacy: {
    en: "Video and sound stay on this computer: nothing is uploaded. Recordings go only to the folder you choose.",
    vi: "Hình và tiếng chỉ ở trên máy này, không gửi đi đâu. Bản ghi chỉ lưu vào thư mục bạn chọn.",
  },
  source: { en: "Open source ({license}): {url}", vi: "Mã nguồn mở ({license}): {url}" },
  tagline: { en: "camera as augmented mirror · see yourself from up to four angles", vi: "camera làm gương tăng cường · xem mình từ tối đa bốn góc" },
  lang: { en: "Tiếng Việt", vi: "English" }, // the button names the OTHER language
  menu_hide: { en: "‹ Hide menu (H)", vi: "‹ Ẩn menu (H)" },
  menu_show: { en: "Show menu (H)", vi: "Hiện menu (H)" },
  allow: { en: "Allow cameras", vi: "Cho phép dùng camera" },
  need_permission: {
    en: "Press “Allow cameras” and accept Chrome’s prompt.",
    vi: "Bấm “Cho phép dùng camera” rồi chấp nhận câu hỏi của Chrome.",
  },
  found: { en: "{n} cameras found", vi: "Tìm thấy {n} camera" },
  slot: { en: "View", vi: "Góc" },
  none: { en: "(not used)", vi: "(không dùng)" },
  mirror: { en: "mirror", vi: "lật gương" },
  share: { en: "⧉ Share a screen / window here", vi: "⧉ Chia sẻ màn hình / cửa sổ vào góc này" },
  surf_monitor: { en: "Screen", vi: "Màn hình" }, // what was shared (Chrome's displaySurface)
  surf_window: { en: "Window", vi: "Cửa sổ" },
  surf_browser: { en: "Chrome tab", vi: "Tab Chrome" },
  share_note: {
    en: "The bar “Sharing … / Stop sharing” is Chrome’s and always shows while sharing. To stop, press ✕ below. (Not mirrored, so text reads.)",
    vi: "Thanh “Sharing … / Stop sharing” là của Chrome, luôn hiện khi đang chia sẻ. Muốn dừng: bấm ✕ dưới đây. (Không lật gương để chữ đọc được.)",
  },
  share_stop: { en: "✕ Stop sharing in this view", vi: "✕ Dừng chia sẻ ở góc này" },
  share_how: {
    en: "Chrome asks what to share: pick one window (or a tab, or the whole screen), then press Share.",
    vi: "Chrome sẽ hỏi chia sẻ gì: chọn một cửa sổ (hoặc một tab, cả màn hình) rồi bấm Share.",
  },
  share_pick: { en: "⧉ Share a screen / window…", vi: "⧉ Chia sẻ màn hình / cửa sổ…" }, // option in each view's list
  share_click: {
    en: "Chrome wants a click to share: press “⧉ Share a screen / window here” under the list.",
    vi: "Chrome cần một cú bấm để chia sẻ: bấm nút “⧉ Chia sẻ màn hình / cửa sổ vào góc này” dưới danh sách.",
  },
  opening: { en: "opening…", vi: "đang mở…" },
  attempt: { en: "try {n}", vi: "lần {n}" },
  retry: { en: "Retry", vi: "Mở lại" },
  err_NotReadableError: {
    en: "the camera is busy (another app?) or the USB port is overloaded",
    vi: "camera đang bận (app khác đang dùng?) hoặc cổng USB quá tải",
  },
  err_OverconstrainedError: { en: "the camera cannot do this resolution", vi: "camera không chạy được độ phân giải này" },
  err_NotAllowedError: { en: "Chrome is not allowed to use the camera", vi: "Chrome chưa được phép dùng camera" },
  err_NotFoundError: { en: "camera not found", vi: "không tìm thấy camera" },
  missing: { en: "not plugged in", vi: "không thấy (đã rút?)" },
  error: { en: "error", vi: "lỗi" },

  adjust: { en: "Adjust picture", vi: "Chỉnh hình" },
  f_bright: { en: "Brightness (display)", vi: "Sáng (hiển thị)" },
  f_contrast: { en: "Contrast (display)", vi: "Tương phản (hiển thị)" },
  f_note: {
    en: "Changes the screen only; recordings and YOLO stay as the camera sees.",
    vi: "Chỉ đổi hình trên màn hình; bản ghi và YOLO vẫn theo hình gốc của camera.",
  },
  f_reset: { en: "Default", vi: "Mặc định" },
  cam_head: { en: "On the camera (also changes recordings and YOLO)", vi: "Trên camera (đổi cả bản ghi và YOLO)" },
  cam_none: { en: "This source offers no settings to the browser.", vi: "Nguồn này không cho trình duyệt chỉnh." },
  cam_reset: { en: "Back to automatic", vi: "Về tự động" },
  c_exposure_mode: { en: "Exposure", vi: "Phơi sáng" },
  c_exposure_comp: { en: "Exposure compensation", vi: "Bù sáng" },
  c_exposure_time: { en: "Exposure time", vi: "Thời gian phơi sáng" },
  c_brightness: { en: "Brightness", vi: "Độ sáng" },
  c_contrast: { en: "Contrast", vi: "Tương phản" },
  c_saturation: { en: "Saturation", vi: "Độ đậm màu" },
  c_sharpness: { en: "Sharpness", vi: "Độ nét" },
  c_wb_mode: { en: "White balance", vi: "Cân bằng trắng" },
  c_color_temp: { en: "Colour temperature", vi: "Nhiệt độ màu" },
  c_focus_mode: { en: "Focus", vi: "Lấy nét" },
  c_focus_dist: { en: "Focus distance", vi: "Khoảng lấy nét" },
  c_zoom: { en: "Zoom", vi: "Thu phóng" },
  mode_manual: { en: "manual (locked)", vi: "chỉnh tay (khoá)" },
  mode_continuous: { en: "automatic", vi: "tự động" },
  "mode_single-shot": { en: "once, then locked", vi: "tự động một lần rồi khoá" },
  mode_none: { en: "off", vi: "tắt" },

  layout: { en: "Layout", vi: "Bố cục" },
  layout_grid: { en: "Grid", vi: "Lưới" },
  layout_focus: { en: "One large", vi: "Một góc lớn" },
  layout_single: { en: "One only", vi: "Chỉ một góc" },
  layout_row: { en: "Row", vi: "Một hàng" },
  resolution: { en: "Resolution", vi: "Độ phân giải" },
  screen_on: { en: "Screen is ON: press to turn black", vi: "Màn hình đang BẬT: bấm để tắt (đen)" },
  screen_off: { en: "Screen is OFF (black): press to show", vi: "Màn hình đang TẮT (đen): bấm để bật" },
  present: { en: "Show to player (hide controls)", vi: "Chiếu cho người chơi (ẩn nút)" },
  fullscreen: { en: "Full screen", vi: "Toàn màn hình" },

  pose_head: { en: "Pose detection", vi: "Nhận diện tư thế" },
  pose_on: { en: "Turn on detection (Y)", vi: "Bật nhận diện (Y)" },
  pose_off: { en: "Turn off detection (Y)", vi: "Tắt nhận diện (Y)" },
  det_head: { en: "Model (D to switch)", vi: "Model (D để đổi)" },
  det_yolo: { en: "YOLO11 + hands", vi: "YOLO11 + bàn tay" },
  det_holistic: { en: "MediaPipe Holistic", vi: "MediaPipe Holistic" },
  det_note_yolo: {
    en: "YOLO11 (Ultralytics): body 17 points, no fingers. Hands (21 points) come from a separate hand model (MediaPipe Hand) that also works with only the hands in the picture.",
    vi: "YOLO11 (Ultralytics): thân 17 điểm, không có ngón. Bàn tay (21 điểm) do một model tay riêng (MediaPipe Hand) tìm, khung chỉ có tay cũng được.",
  },
  det_note_holistic: {
    en: "Holistic: body 33 points + both hands 21 points, one person. It finds the person by the head first, then looks for hands at the body's wrists: head and body must be in the picture. Not for a camera close to the hands.",
    vi: "Holistic: thân 33 điểm + hai bàn tay 21 điểm, một người. Model tìm người qua cái đầu trước, rồi mới tìm tay ở cổ tay của thân: khung hình phải có đầu và thân. Camera quay sát tay thì không dùng được.",
  },
  pose_loading: { en: "loading the model…", vi: "đang tải model…" },
  pose_live: { en: "{ep} · {fps} frames/s shared by {views} views", vi: "{ep} · {fps} khung/giây chia cho {views} góc" },
  pose_loading_model: { en: "loading the model (first time: a few seconds)…", vi: "đang tải model (lần đầu mất vài giây)…" },
  pose_wait: { en: "waiting for a visible view…", vi: "đang chờ một góc đang hiện…" },
  pose_error: { en: "detection error: {name}", vi: "lỗi nhận diện: {name}" },
  hands_on: { en: "Turn on hands, 21 points (T)", vi: "Bật bàn tay, 21 điểm (T)" },
  hands_off: { en: "Turn off hands (T)", vi: "Tắt bàn tay (T)" },
  hands_loading: {
    en: "hands: loading the model (about 23 MB the first time)…",
    vi: "bàn tay: đang tải model (lần đầu khoảng 23 MB)…",
  },
  hands_loading_btn: { en: "Loading hands…", vi: "Đang tải bàn tay…" },
  pose_loading_btn: { en: "Loading the model…", vi: "Đang tải model…" },
  hands_seen: { en: "hands: {n} found (MediaPipe, {d})", vi: "bàn tay: thấy {n} (MediaPipe, {d})" },
  hands_none: {
    en: "hands: none found yet. A hand must be big enough in the picture; try a lower confidence.",
    vi: "bàn tay: chưa thấy bàn tay nào. Tay phải đủ lớn trong khung; thử hạ ngưỡng tin cậy.",
  },
  hands_ready: {
    en: "hands: MediaPipe ({d}); searched around each wrist, or in the whole picture when no body is seen (no face needed)",
    vi: "bàn tay: MediaPipe ({d}); tìm quanh cổ tay, không thấy người thì tìm cả khung (không cần thấy mặt)",
  },
  hands_none_holistic: {
    en: "Holistic found no hand: it needs the head and body in the picture. For a camera close to the hands, use YOLO11 + hands.",
    vi: "Holistic chưa thấy bàn tay: model này cần thấy đầu và thân. Camera quay sát tay thì dùng YOLO11 + bàn tay.",
  },
  hands_error: { en: "hands error: {name}", vi: "lỗi bàn tay: {name}" },
  conf: { en: "Point confidence needed", vi: "Ngưỡng tin cậy điểm khớp" },
  conf_note: {
    en: "Lower shows more elbows and wrists (some wrong); higher shows only sure points.",
    vi: "Thấp hơn: hiện nhiều khuỷu, cổ tay hơn (có điểm sai); cao hơn: chỉ hiện điểm chắc chắn.",
  },
  pose_note: {
    en: "The skeleton is drawn on screen only, not in recordings. If the screen is shown to the player, they see it too.",
    vi: "Khung xương chỉ vẽ trên màn hình, không vào bản ghi. Nếu đang chiếu cho người chơi thì họ cũng thấy.",
  },

  record: { en: "● Record all views", vi: "● Ghi hình mọi góc" },
  stop: { en: "■ Stop recording", vi: "■ Dừng ghi" },
  recording: { en: "Recording {n} views · {time}", vi: "Đang ghi {n} góc · {time}" },
  saved: { en: "Saved {n} files to the chosen folder.", vi: "Đã lưu {n} file vào thư mục đã chọn." },
  no_fs: {
    en: "Recording needs Chrome (it saves straight to a folder).",
    vi: "Ghi hình cần Chrome (lưu thẳng vào một thư mục).",
  },
  export_log: { en: "Save event log ({n})", vi: "Lưu nhật ký thao tác ({n})" },
  empty_stage: { en: "Choose up to four cameras on the left.", vi: "Chọn tối đa bốn camera ở bên trái." },
  hint_click: {
    en: "Click a view to enlarge it; click the large view to go back.",
    vi: "Bấm vào một góc để phóng to; bấm góc lớn để quay lại.",
  },
  keys: {
    en: "Keys: 1–4 enlarge a view · G F S R layout · B screen on/off · M mirror · Y detection · D model · T hands · H menu · P show to player · Esc back",
    vi: "Phím: 1–4 phóng to một góc · G F S R bố cục · B bật/tắt màn hình · M lật gương · Y nhận diện · D model · T bàn tay · H menu · P chiếu cho người chơi · Esc quay lại",
  },
};

export function t(key, lang, vars = {}) {
  const entry = STRINGS[key];
  if (!entry) return key;
  return (entry[lang] ?? entry.en).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
