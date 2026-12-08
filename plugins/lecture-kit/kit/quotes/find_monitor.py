#!/usr/bin/env python3
"""
find_monitor.py — locate the Program Monitor's video area on screen, for any panel layout.
With a TEXT NEST open (transparent background), the video area is pure black (0,0,0), unlike Premiere's grey UI.
Takes a screenshot, finds the largest pure-black rectangle, and returns screen POINTS:
   {"x0": .., "y0": .., "scale": points per frame pixel, "rect_px": [...]}  (frame width from config, default 3840)
Usage: python3 find_monitor.py [frame_width]
"""
import json, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from measure_lines import read_png_rgba

def screen_points():
    """size of the MAIN display in points (screencapture -x captures the main display; the Finder desktop bounds
    span every display, which is wrong with two monitors)"""
    out = subprocess.run(["osascript", "-l", "JavaScript", "-e",
                          'ObjC.import("AppKit"); var f = $.NSScreen.mainScreen.frame; f.size.width + "," + f.size.height'],
                         capture_output=True, text=True).stdout
    w, h = [int(float(v)) for v in out.strip().split(",")]
    return w, h

def find(frame_w=3840):
    with tempfile.TemporaryDirectory() as td:
        shot, small = Path(td) / "s.png", Path(td) / "m.png"
        subprocess.run(["screencapture", "-x", str(shot)], check=True)
        full_w = int(subprocess.run(["sips", "-g", "pixelWidth", str(shot)], capture_output=True, text=True).stdout.split()[-1])
        subprocess.run(["sips", "-Z", "1504", str(shot), "--out", str(small)], check=True, capture_output=True)
        w, h, bpp, rows = read_png_rgba(small)
    black = [[all(r[x * bpp + k] <= 3 for k in range(3)) for x in range(w)] for r in rows]
    # longest run of rows that each contain a long horizontal black run; then the columns black across those rows
    def longest_run(vals):
        best, cur, start, bs = 0, 0, 0, 0
        for i, v in enumerate(vals):
            if v: cur += 1
            else: cur = 0
            if cur > best: best, bs = cur, i - cur + 1
        return bs, best
    # rows with a long black run; the video's left/right edges are the most common run start/end
    # (the card's text breaks some rows, but the margins either side of the centered text stay black)
    from collections import Counter
    runs = [longest_run(black[y]) for y in range(h)]
    long_runs = [(s, n) for s, n in runs if n >= w * 0.12]
    if not long_runs: raise SystemExit("No black video area found: open a text nest in the Program Monitor first.")
    x0 = Counter(s for s, n in long_runs).most_common(1)[0][0]
    x1 = Counter(s + n for s, n in long_runs).most_common(1)[0][0]
    edge_ok = [black[y][x0 + 1] and black[y][x1 - 2] for y in range(h)]
    y0, nh = longest_run(edge_ok)
    if nh < h * 0.08: raise SystemExit("No black video area found: open a text nest in the Program Monitor first.")
    nw = x1 - x0
    pts_w, _ = screen_points()
    s = (full_w / w) / (full_w / pts_w)            # points per scaled pixel
    return {"x0": x0 * s, "y0": y0 * s, "scale": nw * s / frame_w, "rect_px": [x0, y0, nw, nh], "aspect": round(nw / nh, 3)}

if __name__ == "__main__":
    print(json.dumps(find(int(sys.argv[1]) if len(sys.argv) > 1 else 3840)))
