#!/usr/bin/env python3
"""Máy chủ tĩnh cho MirrorriM trên máy (localhost), KHÔNG cho Chrome lưu đệm file.

  python3 serve.py [cổng, mặc định 8770]
Vì sao: http.server thường để Chrome tự giữ file JS cũ một lúc; sau khi sửa app, Chrome có thể ghép module mới
với module cũ và trang trắng. Ở đây mọi file đều gửi kèm "Cache-Control: no-store".
"""
import functools
import http.server
import os
import sys


class NoStore(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
    root = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(NoStore, directory=root)
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as srv:
        print(f"MirrorriM: http://localhost:{port}/  (Ctrl+C để dừng)", flush=True)
        srv.serve_forever()


if __name__ == "__main__":
    main()
