#!/usr/bin/env python3
"""Hàng rào KHÔNG EMOJI: quét mọi file phục vụ (html, js, css, md) của MirrorriM.

  python3 tools/no_emoji.py          → in từng chỗ vi phạm, thoát mã 1 nếu có
Tự thử hai chiều trước khi quét: một chuỗi có emoji PHẢI bị bắt, một chuỗi toàn ký hiệu thường PHẢI qua.
Emoji = ký tự trong khối emoji của SMP (U+1F000–U+1FAFF), mọi ký tự có U+FE0F theo sau,
và các ký tự BMP có Emoji_Presentation=Yes (danh sách BMP_EMOJI dưới đây; ⛔ ⚓ trông như ký hiệu nhưng LÀ emoji).
"""
import pathlib
import sys

BMP_EMOJI = set(
    "⌚⌛⏩⏪⏫⏬⏰⏳◽◾☔☕♈♉♊♋♌♍♎♏♐♑♒♓♿⚓⚡⚪⚫⚽⚾⛄⛅⛎⛔⛪⛲⛳⛵⛺⛽"
    "✅✊✋✨❌❎❓❔❕❗➕➖➗➰➿⬛⬜⭐⭕"
)


def bad_chars(text):
    out = []
    for i, ch in enumerate(text):
        cp = ord(ch)
        if 0x1F000 <= cp <= 0x1FAFF or ch in BMP_EMOJI or (cp == 0xFE0F and i > 0):
            out.append((i, ch))
    return out


def self_test():
    assert bad_chars("Dừng ⛔"), "fence must catch ⛔"
    assert bad_chars("ok \U0001F50D"), "fence must catch SMP emoji"
    assert bad_chars("x❤️"), "fence must catch FE0F sequences"
    assert not bad_chars("● Ghi ■ Dừng ✓ ✕ ▸ ⓘ ☰ ⚠ ↻ × · – “ ”"), "plain symbols must pass"


def main():
    self_test()
    root = pathlib.Path(__file__).resolve().parent.parent
    found = 0
    for p in sorted(root.rglob("*")):
        if p.suffix not in {".html", ".js", ".css", ".md"} or not p.is_file():
            continue
        for ln, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
            for _, ch in bad_chars(line):
                found += 1
                print(f"{p.relative_to(root)}:{ln}: U+{ord(ch):04X} {ch!r}")
    print("Không emoji: ổn" if not found else f"{found} chỗ có emoji")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
