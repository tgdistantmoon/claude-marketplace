#!/usr/bin/env python3
"""ink.py frame.png [frame.png ...] -> fraction of 'text ink' pixels in the quote area (rows 600-1250) per frame.
Used to see when a card is fully visible vs partly wiped (masks)."""
import subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from measure_lines import read_png_rgba

def ink(path):
    with tempfile.TemporaryDirectory() as td:
        s = Path(td) / "s.png"
        subprocess.run(["sips", "-z", "540", "960", str(path), "--out", str(s)], check=True, capture_output=True)
        w, h, bpp, rows = read_png_rgba(s)
    n = 0
    for y in range(150, 312):                       # rows 600-1250 of 2160, scaled by 1/4
        r = rows[y]
        for x in range(0, w * bpp, bpp):
            if (r[x + 3] if bpp == 4 else 255) > 60 and r[x] > 150: n += 1
    return n

if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(Path(p).name, ink(p))
