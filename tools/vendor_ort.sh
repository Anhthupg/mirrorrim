#!/bin/sh
# Tải onnxruntime-web (chạy model YOLO trong trình duyệt, WebGPU, dự phòng WASM) về vendor/onnxruntime-web/.
# Để sẵn trong app (không gọi CDN) để phòng thu không cần mạng. Chạy lại khi muốn đổi phiên bản:
#   tools/vendor_ort.sh [phiên bản, mặc định 1.31.1]
set -e
VER="${1:-1.31.1}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/vendor/onnxruntime-web"
TMP="$(mktemp -d)"
cd "$TMP"
npm pack "onnxruntime-web@$VER" --silent >/dev/null
tar xzf "onnxruntime-web-$VER.tgz"
mkdir -p "$OUT"
cp package/dist/ort.webgpu.bundle.min.mjs package/dist/ort-wasm-simd-threaded.asyncify.mjs package/dist/ort-wasm-simd-threaded.asyncify.wasm "$OUT/"
printf 'onnxruntime-web %s (npm), MIT License, Copyright (c) Microsoft Corporation.\nhttps://github.com/microsoft/onnxruntime\n' "$VER" > "$OUT/VERSION"
rm -rf "$TMP"
echo "onnxruntime-web $VER → $OUT"
ls -la "$OUT"
