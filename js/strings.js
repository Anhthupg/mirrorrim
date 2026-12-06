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
  err_FolderGone: {
    en: "the chosen folder was deleted or moved: press again to choose a folder",
    vi: "thư mục đã chọn bị xoá hoặc dời đi: bấm lại để chọn thư mục",
  },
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
    en: "The skeleton is drawn on screen only: it is never in the views' own videos. It is in the whole-screen snapshot and recording, and while recording every detected frame also goes to a raw skeleton file (.jsonl). If the screen is shown to the player, they see it too.",
    vi: "Khung xương chỉ vẽ trên màn hình, không bao giờ vào video của từng góc. Nó có trong ảnh chụp và video cả màn hình; khi đang ghi, mỗi khung đã nhận diện cũng vào một file khung xương thô (.jsonl). Nếu đang chiếu cho người chơi thì họ cũng thấy.",
  },
  pal_head: { en: "Skeleton colours", vi: "Màu khung xương" },
  pal_logo: { en: "Blue / orange (logo)", vi: "Xanh / cam (logo)" },
  pal_contrast: { en: "Yellow / magenta (high contrast)", vi: "Vàng / hồng sen (tương phản cao)" },
  pal_dark: { en: "Dark blue / red, white outline (light background)", vi: "Xanh đậm / đỏ, viền trắng (nền sáng)" },
  pal_note: {
    en: "The player's left side one colour, right side the other; the third colour (white in the logo set) = the middle of the body, OR side NOT KNOWN: when the camera does not see the head and a shoulder (only a forearm, a hand), nobody can tell a left arm from a right one, so no side colour is shown. If clothes or the background match the skeleton, pick another set. Only the skeleton changes colour, never the picture.",
    vi: "Bên trái người chơi một màu, bên phải một màu; màu thứ ba (trắng ở bộ logo) = giữa thân, HOẶC KHÔNG BIẾT BÊN: khi camera không thấy đầu và một vai (chỉ thấy cẳng tay, bàn tay) thì không ai biết đó là tay trái hay phải, nên app không tô màu bên. Áo hay nền trùng màu khung xương thì chọn bộ khác. Chỉ đổi màu khung xương, không đổi màu hình.",
  },

  ang_head: { en: "Joint angles (degrees)", vi: "Số đo góc khớp (độ)" },
  ang_on: { en: "Show joint angles (A)", vi: "Bật số đo góc (A)" },
  ang_off: { en: "Hide joint angles (A)", vi: "Tắt số đo góc (A)" },
  ang_pick: {
    en: "Click a joint on the drawings to measure it; click again to stop. The arc shows what is measured, as on the video.",
    vi: "Bấm vào khớp trên hình để đo; bấm lần nữa để thôi. Cung tròn cho thấy góc được đo, y như trên video.",
  },
  ang_fig_body: { en: "Whole body, as in a mirror", vi: "Toàn thân, như trong gương" },
  ang_fig_hand: { en: "Fingers (every hand that is seen)", vi: "Ngón tay (mọi bàn tay thấy được)" },
  side_L: { en: "left", vi: "trái" },
  side_R: { en: "right", vi: "phải" },
  ang_named: { en: "{side} {joint}", vi: "{joint} {side}" }, // word order differs: "left elbow" / "khuỷu tay trái"
  ang_n_shoulder: { en: "shoulder", vi: "vai" },
  ang_n_elbow: { en: "elbow", vi: "khuỷu tay" },
  ang_n_wrist: { en: "wrist", vi: "cổ tay" },
  ang_n_neck: { en: "head / neck (0° = upright)", vi: "đầu / cổ (0° = thẳng đứng)" },
  ang_n_hip: { en: "hip", vi: "hông" },
  ang_n_knee: { en: "knee", vi: "đầu gối" },
  ang_n_ankle: { en: "ankle", vi: "cổ chân" },
  ang_only_holistic: {
    en: "(only with MediaPipe Holistic: YOLO has no foot point)",
    vi: "(chỉ đo được với MediaPipe Holistic: YOLO không có điểm bàn chân)",
  },
  ang_pre_legs: { en: "Legs", vi: "Chân" },
  ang_n_trunk: { en: "back (0° = upright)", vi: "lưng (0° = thẳng đứng)" },
  fg_thumb: { en: "thumb", vi: "ngón cái" },
  fg_index: { en: "index finger", vi: "ngón trỏ" },
  fg_middle: { en: "middle finger", vi: "ngón giữa" },
  fg_ring: { en: "ring finger", vi: "ngón áp út" },
  fg_pinky: { en: "little finger", vi: "ngón út" },
  jl_mcp: { en: "base knuckle", vi: "khớp gốc" },
  jl_pip: { en: "middle joint", vi: "khớp giữa" },
  jl_dip: { en: "end joint", vi: "khớp đầu" },
  jl_ip: { en: "end joint", vi: "khớp đầu" },
  ang_pre_arms: { en: "Arms", vi: "Cánh tay" },
  ang_pre_fingers: { en: "All finger joints", vi: "Mọi đốt ngón" },
  ang_pre_posture: { en: "Neck and back", vi: "Cổ và lưng" },
  ang_pre_none: { en: "Clear", vi: "Bỏ hết" },
  ang_views: { en: "Show on views:", vi: "Hiện ở góc:" },
  ang_chosen: { en: "Measuring ({n}): {list}", vi: "Đang đo ({n}): {list}" },
  ang_chosen_none: { en: "No joint chosen yet.", vi: "Chưa chọn khớp nào." },
  ang_note: {
    en: "180° = in a straight line. These are angles AS THIS CAMERA SEES THEM (2D): right when the joint moves in a plane facing the camera (an elbow seen from the side); seen at a slant, the number is off. The wrist needs the elbow and the hand in the picture; finger joints turn the hand model on. With no head and shoulder in the picture the side is not known: a chosen joint is then measured on the arm or leg that is seen, in the neutral colour.",
    vi: "180° = thẳng hàng. Đây là góc NHÌN THẤY trong hình của camera này (2D): đúng khi khớp cử động trong mặt phẳng đối diện camera (ví dụ khuỷu nhìn từ bên hông); nhìn chéo thì số lệch. Cổ tay cần thấy cả khuỷu và bàn tay; chọn đốt ngón thì bàn tay tự bật. Không thấy đầu và vai thì không biết bên: khớp đã chọn được đo trên tay / chân đang thấy, màu trung tính.",
  },

  mic_head: { en: "Microphone (sound)", vi: "Micro (ghi tiếng)" },
  mic_allow: { en: "Allow microphone", vi: "Cho phép dùng micro" },
  mic_none: { en: "(no sound)", vi: "(không ghi tiếng)" },
  mic_n: { en: "Microphone", vi: "Micro" }, // a microphone with no name yet: "Microphone 1"
  mic_live: { en: "{rate} kHz · {ch} ch · {proc}", vi: "{rate} kHz · {ch} kênh · {proc}" },
  mic_proc_off: {
    en: "echo cancellation, noise suppression, auto gain: off (sound as it is)",
    vi: "khử vọng, khử ồn, tự chỉnh âm lượng: tắt (tiếng giữ nguyên)",
  },
  mic_proc_on: { en: "Chrome kept on: {list}", vi: "Chrome vẫn bật: {list}" },
  mic_missing: { en: "the chosen microphone is not plugged in", vi: "không thấy micro đã chọn (đã rút?)" },
  mic_note: {
    en: "Sound is saved as its own file (Opus, 192 kbps), started together with the videos. Nothing is played to the speakers. The bar shows the level: red means too loud (clipping), turn the input down.",
    vi: "Tiếng lưu thành file riêng (Opus, 192 kbps), bắt đầu cùng lúc với video. Không phát ra loa. Thanh cho thấy mức tiếng: đỏ là quá to (bị vỡ tiếng), hạ mức thu xuống.",
  },
  mic_err_NotReadableError: { en: "the microphone is busy or cannot be read", vi: "micro đang bận hoặc không đọc được" },
  mic_err_NotAllowedError: { en: "Chrome is not allowed to use the microphone", vi: "Chrome chưa được phép dùng micro" },
  mic_err_NotFoundError: { en: "microphone not found", vi: "không tìm thấy micro" },
  mic_err_OverconstrainedError: { en: "the microphone cannot run with these settings", vi: "micro không chạy được với cài đặt này" },
  mic_err_ended: { en: "the microphone was unplugged or stopped", vi: "micro đã bị rút ra hoặc ngừng" },

  rec_head: { en: "Record", vi: "Ghi lại" },
  rec_what: { en: "What to record", vi: "Ghi những gì" },
  rec_view: { en: "View {n} · {name}", vi: "Góc {n} · {name}" },
  rec_screen: { en: "Whole screen: the grid as seen, as one video, with sound", vi: "Cả màn hình: lưới như đang thấy, thành một video, kèm tiếng" },
  rec_audio_yes: { en: "+ sound: {name}", vi: "+ tiếng: {name}" },
  rec_audio_no: { en: "no sound (no microphone chosen above)", vi: "không ghi tiếng (chưa chọn micro ở trên)" },
  rec_clean: {
    en: "Each view's video is the camera's own picture: no skeleton, no display adjustment, not mirrored. With detection on, a raw skeleton file (.jsonl) is saved too.",
    vi: "Video từng góc là hình gốc của camera: không khung xương, không chỉnh hiển thị, không lật gương. Đang bật nhận diện thì lưu thêm file khung xương thô (.jsonl).",
  },
  rec_nothing: {
    en: "Nothing to record: tick a view or the whole screen, or choose a microphone.",
    vi: "Chưa có gì để ghi: đánh dấu một góc hoặc cả màn hình, hoặc chọn micro.",
  },
  rec_part_views: { en: "{n} views", vi: "{n} góc" },
  rec_part_audio: { en: "sound", vi: "tiếng" },
  rec_part_screen: { en: "whole screen", vi: "cả màn hình" },
  rec_part_skel: { en: "skeleton", vi: "khung xương" },
  record: { en: "● Record", vi: "● Ghi" },
  stop: { en: "■ Stop recording", vi: "■ Dừng ghi" },
  recording: { en: "Recording {what} · {time}", vi: "Đang ghi {what} · {time}" },
  snap_views: { en: "Snapshot each view", vi: "Chụp từng góc" },
  snap_screen: { en: "Snapshot the screen", vi: "Chụp cả màn hình" },
  snapped: { en: "Saved {n} pictures (PNG) to the chosen folder.", vi: "Đã lưu {n} ảnh (PNG) vào thư mục đã chọn." },
  folder_hint: {
    en: "The first Record or Snapshot asks for a folder. Any folder works EXCEPT the whole home, Desktop, Documents or Downloads folder (Chrome says “contains system files”); a folder inside them is fine, e.g. Desktop/MirrorriM (make it with “New Folder”).",
    vi: "Lần đầu bấm Ghi hay Chụp, Chrome hỏi chọn thư mục. Chọn thư mục nào cũng được, TRỪ nguyên thư mục nhà, Desktop, Documents hay Downloads (Chrome báo “contains system files”); thư mục con bên trong thì được, ví dụ Desktop/MirrorriM (bấm “New Folder” để tạo).",
  },
  folder_now: { en: "Saving to the folder: {name}", vi: "Lưu vào thư mục: {name}" },
  folder_cancel: {
    en: "No folder chosen, so nothing was recorded or saved. If Chrome said “contains system files”: press “Choose a different folder”, go INTO Desktop (or Documents, Movies…), make a folder with “New Folder” (e.g. MirrorriM) and choose it.",
    vi: "Chưa chọn thư mục nên chưa ghi / chưa lưu gì. Nếu Chrome báo “contains system files”: bấm “Choose a different folder”, đi VÀO trong Desktop (hoặc Documents, Phim…), bấm “New Folder” tạo một thư mục (ví dụ MirrorriM) rồi chọn nó.",
  },
  saved: { en: "Saved {n} files to the chosen folder.", vi: "Đã lưu {n} file vào thư mục đã chọn." },
  no_fs: {
    en: "Recording needs Chrome (it saves straight to a folder).",
    vi: "Ghi hình cần Chrome (lưu thẳng vào một thư mục).",
  },
  export_log: { en: "Save event log ({n})", vi: "Lưu nhật ký thao tác ({n})" },

  // How to share on a video call: one list item per key in SHARE_GUIDE (below), in that order.
  zg_head: { en: "Share on Zoom / Google Meet", vi: "Chia sẻ qua Zoom / Google Meet" },
  zg_window: {
    en: "In Zoom or Meet press Share screen and choose the Chrome WINDOW that has MirrorriM open (the whole screen is not needed). Then press P here: the menu hides and the others see only the views (Esc brings it back).",
    vi: "Trong Zoom hay Meet bấm Chia sẻ màn hình, chọn CỬA SỔ Chrome đang mở MirrorriM (không cần chia sẻ cả màn hình). Rồi bấm P ở đây: menu ẩn đi, người xem chỉ thấy các góc (Esc để hiện lại).",
  },
  zg_mirror: {
    en: "A mirrored view reaches them mirrored too. To show them the true picture, untick “mirror” for that view.",
    vi: "Góc nào đang lật gương thì người xem cũng thấy hình lật. Muốn họ thấy hình thật thì bỏ ô “lật gương” của góc đó.",
  },
  zg_zoom: {
    en: "Instrument sound on Zoom (desktop app only; the browser version has no such setting): Settings → Audio → tick “Original sound for musicians” (some versions put it under “Audio profile”). Then turn it on in the meeting: the button at the top left, or the ^ next to the microphone. Check it in every meeting: it can switch back off.",
    vi: "Tiếng đàn qua Zoom (chỉ app Zoom trên máy tính; bản chạy trong trình duyệt không có): Settings (Cài đặt) → Audio (Âm thanh) → đánh dấu “Original sound for musicians” (tiếng gốc cho nhạc công; có bản để trong mục “Audio profile”). Rồi bật nó trong cuộc họp: nút ở góc trên bên trái, hoặc dấu ^ cạnh nút micro. Mỗi cuộc họp nên kiểm lại: có khi nó tự tắt.",
  },
  zg_meet: {
    en: "Google Meet has no musician mode. Turn noise cancellation off: More options (⋮) → Settings → Audio → Noise cancellation (only some accounts have it).",
    vi: "Google Meet không có chế độ cho nhạc công. Tắt lọc tiếng ồn: Tuỳ chọn khác (⋮) → Cài đặt → Âm thanh → Noise cancellation / Khử tiếng ồn (chỉ một số tài khoản có).",
  },
  zg_obs: {
    en: "To make MirrorriM appear as a camera (instead of sharing a window): in OBS Studio (free) add a capture of the Chrome window (on a Mac: macOS Screen Capture → Window), press “Start Virtual Camera”, then choose the camera “OBS Virtual Camera” in Zoom or Meet. The first time, macOS asks to allow OBS's camera extension.",
    vi: "Muốn MirrorriM hiện như một camera (thay vì chia sẻ cửa sổ): trong OBS Studio (miễn phí) thêm nguồn chụp cửa sổ Chrome (trên Mac: macOS Screen Capture → Window), bấm “Start Virtual Camera”, rồi trong Zoom hay Meet chọn camera “OBS Virtual Camera”. Lần đầu macOS sẽ hỏi cho phép phần mở rộng camera của OBS.",
  },
  zg_local: {
    en: "Pictures and sound leave this computer only through Zoom or Meet, while you share. MirrorriM itself sends nothing.",
    vi: "Hình và tiếng chỉ rời máy qua chính Zoom/Meet, khi bạn chia sẻ. MirrorriM không gửi gì đi.",
  },
  empty_stage: { en: "Choose up to four cameras on the left.", vi: "Chọn tối đa bốn camera ở bên trái." },
  hint_click: {
    en: "Click a view to enlarge it; click the large view to go back.",
    vi: "Bấm vào một góc để phóng to; bấm góc lớn để quay lại.",
  },
  keys: {
    en: "Keys: 1–4 enlarge a view · G F S R layout · B screen on/off · M mirror · Y detection · D model · T hands · A joint angles · H menu · P show to player · Esc back",
    vi: "Phím: 1–4 phóng to một góc · G F S R bố cục · B bật/tắt màn hình · M lật gương · Y nhận diện · D model · T bàn tay · A số đo góc · H menu · P chiếu cho người chơi · Esc quay lại",
  },
};

// The Zoom / Meet guide, in order (panel.js builds one list item per key).
export const SHARE_GUIDE = ["zg_window", "zg_mirror", "zg_zoom", "zg_meet", "zg_obs", "zg_local"];

export function t(key, lang, vars = {}) {
  const entry = STRINGS[key];
  if (!entry) return key;
  return (entry[lang] ?? entry.en).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
