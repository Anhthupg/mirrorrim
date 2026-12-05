#!/bin/sh
# Tải MediaPipe Tasks Vision (Google, Apache-2.0), model bàn tay Hand Landmarker (21 điểm mỗi tay) và model Holistic
# (thân 33 điểm + hai bàn tay + mặt) để chạy trong
# trình duyệt, không cần mạng lúc dùng:
#   vendor/mediapipe/   ← vision_bundle.mjs + wasm (từ npm @mediapipe/tasks-vision)
#   models/hand_landmarker.task, models/holistic_landmarker.task  ← model float16 (Google storage, bản "latest"
#   tại ngày tải; kích thước ghi trong vendor/mediapipe/VERSION)
#   tools/vendor_mediapipe.sh [phiên bản npm, mặc định 1.3.0]
set -e
VER="${1:-1.3.0}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/vendor/mediapipe"
TMP="$(mktemp -d)"
cd "$TMP"
npm pack "@mediapipe/tasks-vision@$VER" --silent >/dev/null
tar xzf mediapipe-tasks-vision-*.tgz
mkdir -p "$OUT/wasm" "$ROOT/models"
cp package/vision_bundle.mjs package/LICENSE "$OUT/"
cp package/wasm/vision_wasm_internal.js package/wasm/vision_wasm_internal.wasm "$OUT/wasm/"
curl -sSfL -o "$ROOT/models/hand_landmarker.task" \
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task"
curl -sSfL -o "$ROOT/models/holistic_landmarker.task" \
  "https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/latest/holistic_landmarker.task"
SIZE=$(wc -c < "$ROOT/models/hand_landmarker.task" | tr -d ' ')
SIZE2=$(wc -c < "$ROOT/models/holistic_landmarker.task" | tr -d ' ')
printf '@mediapipe/tasks-vision %s (npm), Apache License 2.0, Google LLC.\nhand_landmarker.task: float16/latest, %s bytes; holistic_landmarker.task: float16/latest, %s bytes; tải %s\n' \
  "$VER" "$SIZE" "$SIZE2" "$(date +%Y-%m-%d)" > "$OUT/VERSION"
rm -rf "$TMP"
cat "$OUT/VERSION"
