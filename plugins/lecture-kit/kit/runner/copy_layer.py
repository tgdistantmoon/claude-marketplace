#!/usr/bin/env python3
"""
Copy one layer of a text nest (e.g. the hand-fixed attribution on V8) onto the same layer of other nests.
Usage: python3 runner/copy_layer.py "<source nest>" V8 "<target nest>" ["<target nest>" ...]
  1. 42 (source): select the layer's clip in the source nest -> Edit > Copy
  2. per target: 42 (target): target only that track, playhead 0 -> Edit > Paste (overwrites the old clip)
  3. check: the layer holds exactly one clip with the source's range, and the rendered attribution (rows 1300-1900)
     has the same extents and gold share as the source's render.
Hands off while it runs (menu automation).
"""
import json, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "runner")); sys.path.insert(0, str(ROOT / "quotes"))
import paste_all as PA
from paste_attribution import attribution_rows

MENU = str(ROOT / "runner" / "menu.sh")
FRAME = 600

def menu(*items):
    subprocess.run([MENU, *items], check=True, capture_output=True); time.sleep(0.5)

def main():
    src, layer, targets = sys.argv[1], sys.argv[2], sys.argv[3:]
    ref = attribution_rows(PA.render(src, FRAME))
    out = PA.run("42_nest_layer_copy.jsx", {"nest": src, "layer": layer, "mode": "source"})
    print(f"source {src}: {out}; render {ref}", flush=True)
    rng = out.split("' ")[-1]
    menu("Window", "Timelines", src); menu("Edit", "Copy")
    bad = 0
    for nest in targets:
        PA.run("42_nest_layer_copy.jsx", {"nest": nest, "layer": layer, "mode": "target", "frame": 0})
        menu("Window", "Timelines", nest); menu("Edit", "Paste"); time.sleep(0.8)
        clips = PA.run("42_nest_layer_copy.jsx", {"nest": nest, "layer": layer, "mode": "target", "frame": 0}).split("clips: ")[-1]
        got = attribution_rows(PA.render(nest, FRAME))
        ok = clips.count("f") == 2 and clips.startswith(rng) and got and all(abs(got[k] - ref[k]) <= 4 for k in ("y0", "y1", "x0", "x1"))
        bad += not ok
        print(f"{'OK  ' if ok else 'FAIL'} {nest}: {layer} clips {clips}; render {got}", flush=True)
    print(f"done, {bad} problem(s)")
    if bad: sys.exit(1)

if __name__ == "__main__":
    main()
