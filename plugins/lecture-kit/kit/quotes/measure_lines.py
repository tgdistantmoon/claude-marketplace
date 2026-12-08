#!/usr/bin/env python3
"""
Find the text lines of the quote card in a rendered nest frame (RGBA PNG, transparent background).
Prints the pixel rows (in the full 2160-high frame) of each text line above the attribution.

Usage: python3 measure_lines.py frame.png [--max-y 0.66]
Uses macOS `sips` to squeeze the width (keeps every row), then a minimal PNG decoder (no PIL needed).
"""
import json, struct, subprocess, sys, tempfile, zlib
from pathlib import Path

def read_png_rgba(path):
    data = Path(path).read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    pos, idat, w = 8, b"", None
    while pos < len(data):
        ln, typ = struct.unpack(">I4s", data[pos:pos + 8]); body = data[pos + 8:pos + 8 + ln]; pos += 12 + ln
        if typ == b"IHDR":
            w, h, depth, ctype, _, _, inter = struct.unpack(">IIBBBBB", body)
            assert depth == 8 and ctype in (6, 2) and inter == 0, (depth, ctype, inter)
            bpp = 4 if ctype == 6 else 3
        elif typ == b"IDAT": idat += body
        elif typ == b"IEND": break
    raw, stride, rows, prev = zlib.decompress(idat), w * bpp, [], bytearray(w * bpp)
    i = 0
    for _ in range(h):
        f = raw[i]; line = bytearray(raw[i + 1:i + 1 + stride]); i += 1 + stride
        if f == 1:
            for x in range(bpp, stride): line[x] = (line[x] + line[x - bpp]) & 255
        elif f == 2:
            for x in range(stride): line[x] = (line[x] + prev[x]) & 255
        elif f == 3:
            for x in range(stride): line[x] = (line[x] + ((line[x - bpp] if x >= bpp else 0) + prev[x]) // 2) & 255
        elif f == 4:
            for x in range(stride):
                a = line[x - bpp] if x >= bpp else 0; b = prev[x]; c = prev[x - bpp] if x >= bpp else 0
                p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append(line); prev = line
    return w, h, bpp, rows

def text_lines(path, max_y=0.66, min_gap=8, thresh=60):
    with tempfile.TemporaryDirectory() as td:
        small = Path(td) / "s.png"
        subprocess.run(["sips", "-z", "2160", "480", str(path), "--out", str(small)], check=True, capture_output=True)
        w, h, bpp, rows = read_png_rgba(small)
    ink = []
    for y in range(int(h * max_y)):
        r = rows[y]
        # text pixel: visible (alpha) and bright (white text)
        ink.append(any(r[x + 3] > thresh and r[x] > 150 for x in range(0, w * bpp, bpp)) if bpp == 4 else any(v > 150 for v in r))
    lines, y = [], 0
    while y < len(ink):
        if ink[y]:
            y0 = y
            while y < len(ink) and (ink[y] or any(ink[y:y + min_gap])): y += 1
            lines.append((y0, y - 1))
        y += 1
    return h, lines

if __name__ == "__main__":
    p = sys.argv[1]; my = float(sys.argv[sys.argv.index("--max-y") + 1]) if "--max-y" in sys.argv else 0.66
    h, lines = text_lines(p, my)
    print(json.dumps({"height": h, "center": h / 2, "lines": lines,
                      "last_line_top": lines[-1][0] if lines else None,
                      "offset_from_center": (lines[-1][0] - h / 2) if lines else None}))
