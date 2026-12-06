#!/bin/sh
# Sửa file .webm của MirrorriM sau buổi ghi. Chrome (MediaRecorder) ghi file KHÔNG có thời lượng và mục lục
# (ffprobe: duration=N/A), nên vài trình phát / phần mềm phân tích tua chậm hoặc không biết file dài bao lâu.
# Lệnh này đóng gói lại bằng ffmpeg -c copy: KHÔNG nén lại, hình và tiếng giữ nguyên từng bit, mốc thời gian giữ nguyên.
# Ra file mới <tên>_remux.webm bên cạnh; file gốc không bị đụng; file đã có bản _remux thì bỏ qua.
#
#   tools/remux.sh <thư mục hoặc file .webm> ...
#
# Fix MirrorriM .webm files after a session: Chrome writes them without duration or index. This re-packs them with
# ffmpeg -c copy (no re-encoding: every bit of picture and sound and every timestamp is kept) into <name>_remux.webm.
# Needs ffmpeg (macOS: brew install ffmpeg).
set -eu
command -v ffmpeg >/dev/null 2>&1 || { echo "Cần ffmpeg (macOS: brew install ffmpeg) / ffmpeg is needed"; exit 1; }
[ $# -gt 0 ] || { echo "Dùng / usage: tools/remux.sh <thư mục|file.webm> ..."; exit 1; }
find "$@" -type f -name '*.webm' ! -name '*_remux.webm' | while IFS= read -r src; do
  out="${src%.webm}_remux.webm"
  if [ -e "$out" ]; then echo "đã có / exists: $out"; continue; fi
  ffmpeg -v error -nostdin -i "$src" -map 0 -c copy "$out" && echo "xong / done: $out"
done
