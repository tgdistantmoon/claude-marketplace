#!/usr/bin/env python3
"""line_extents.py frame.png -> for each quote text line: rows and horizontal ink extent (pixels of the 3840-wide frame)."""
import json, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from measure_lines import read_png_rgba, text_lines

def extents(path):
    h, lines = text_lines(path)
    with tempfile.TemporaryDirectory() as td:
        s = Path(td) / "s.png"
        subprocess.run(["sips", "-z", "2160", "1920", str(path), "--out", str(s)], check=True, capture_output=True)
        w, hh, bpp, rows = read_png_rgba(s)
    out = []
    for y0, y1 in lines:
        xs = [x for y in range(y0, y1 + 1, 3) for x in range(w) if rows[y][x * bpp + 3] > 60 and rows[y][x * bpp] > 150]
        out.append({"rows": [y0, y1], "x0": min(xs) * 2, "x1": max(xs) * 2, "width": (max(xs) - min(xs)) * 2})
    return out

if __name__ == "__main__":
    print(json.dumps(extents(sys.argv[1])))
