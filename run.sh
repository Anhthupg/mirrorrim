#!/bin/sh
# Mở MirrorriM: chạy máy chủ tĩnh trên máy (localhost được Chrome cho dùng camera) rồi mở Chrome.
# Dừng: Ctrl+C trong cửa sổ Terminal này.
cd "$(dirname "$0")" || exit 1
PORT="${1:-8770}"
( sleep 1; open -a "Google Chrome" "http://localhost:$PORT/" ) &
exec python3 serve.py "$PORT"   # localhost only, no browser caching (see serve.py)
