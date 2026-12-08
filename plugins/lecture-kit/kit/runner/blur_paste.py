#!/usr/bin/env python3
"""
Copy the editor's V14 rack-focus blur ("Adjustment Layer - Rack Focus", 95 f, marker 44 f in) onto other cut points.
Usage: python3 runner/blur_paste.py <source start frame> <cut frame> [cut frame ...]
  Each copy starts at cut - 44 so its marker (the blur peak) lands on the cut. Refuses any cut where V14 is busy.
  1. 64 source: select the V14 clip at <source> -> Edit > Copy
  2. per cut: 64 target (V14 only, playhead cut-44) -> Edit > Paste
Hands off while it runs (menu automation).
"""
import json, os, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SEQ = os.environ.get("SEQ") or json.load(open(ROOT / "config" / "lecture.json"))["sequence"]; MENU = str(ROOT / "runner" / "menu.sh"); OFF, LEN = 44, 95
def run(args):
    out = subprocess.run([str(ROOT / "runner" / "run_in_premiere.sh"), "scripts/64_stack_layers.jsx", "120", json.dumps({"seq": SEQ, "tracks": [14], **args})], capture_output=True, text=True).stdout
    if "\nOK" not in out: raise SystemExit("FAILED: " + out[-600:])
    return out.split("\nOK\n", 1)[1].strip()
def menu(*items): subprocess.run([MENU, *items], check=True, capture_output=True); time.sleep(0.6)
src, cuts = int(sys.argv[1]), [int(x) for x in sys.argv[2:] if x != "--check"]
starts = [c - OFF for c in cuts]
ok = []
for line in run({"mode": "free", "frames": starts, "len": LEN}).splitlines():
    s, state = line.split()[:2]
    if state != "free": print("SKIP busy", line); continue
    ok.append(int(s))
if "--check" in sys.argv: raise SystemExit(0)
print(run({"mode": "source", "at": src}))
menu("Window", "Timelines", SEQ); menu("Edit", "Copy")
for s in ok:
    print(run({"mode": "target", "frame": s, "len": LEN}), "-> marker at", s + OFF, flush=True)
    menu("Window", "Timelines", SEQ); menu("Edit", "Paste"); time.sleep(0.8)
print("DONE", len(ok))
