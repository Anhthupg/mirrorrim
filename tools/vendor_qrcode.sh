#!/bin/sh
# Tải qrcode-generator (vẽ mã QR để ghép điện thoại, Kazuhiko Arase, MIT) về vendor/qrcode-generator/.
# Để sẵn trong app (không gọi CDN). Đọc mã QR thì dùng BarcodeDetector có sẵn trong Chrome, không cần thư viện.
#   tools/vendor_qrcode.sh [phiên bản, mặc định 2.0.4]
set -e
VER="${1:-2.0.4}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/vendor/qrcode-generator"
TMP="$(mktemp -d)"
cd "$TMP"
npm pack "qrcode-generator@$VER" --silent >/dev/null
tar xzf "qrcode-generator-$VER.tgz"
mkdir -p "$OUT"
cp package/dist/qrcode.mjs "$OUT/"
printf 'qrcode-generator %s (npm), MIT License, Copyright (c) 2009 Kazuhiko Arase.\nhttps://github.com/kazuhikoarase/qrcode-generator\n' "$VER" > "$OUT/VERSION"
rm -rf "$TMP"
echo "qrcode-generator $VER → $OUT"
