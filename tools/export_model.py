#!/usr/bin/env python3
"""Xuất model nhận diện tư thế YOLO11-pose (Ultralytics) sang ONNX để chạy trong trình duyệt.

  <python có ultralytics + onnx> tools/export_model.py [n|s|m]     (mặc định n: nhỏ nhất, nhanh nhất)
Ra: models/yolo11{n,s,m}-pose.onnx (đầu vào 1×3×640×640, đầu ra 1×56×8400: 4 hộp + 1 độ tin + 17 điểm × 3).
File .onnx là SẢN PHẨM SINH RA: đừng sửa tay, chạy lại script này.
Giấy phép: model và trọng số YOLO11 của Ultralytics là AGPL-3.0.
"""
import os
import shutil
import sys
import tempfile

from ultralytics import YOLO

size = (sys.argv[1] if len(sys.argv) > 1 else "n").strip()
assert size in {"n", "s", "m"}, "kích cỡ: n, s hoặc m"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out_dir = os.path.join(root, "models")
os.makedirs(out_dir, exist_ok=True)
with tempfile.TemporaryDirectory() as td:
    os.chdir(td)  # trọng số .pt tải về nằm ở thư mục tạm, không lẫn vào app
    path = YOLO(f"yolo11{size}-pose.pt").export(format="onnx", imgsz=640, opset=17, simplify=True, dynamic=False)
    dest = os.path.join(out_dir, os.path.basename(path))
    shutil.copy(path, dest)
print("→", dest, f"{os.path.getsize(dest) / 1e6:.1f} MB")
