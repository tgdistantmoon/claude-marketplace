#!/usr/bin/env python3
"""
Copy the editor's archival effect layers (V5 paper texture + V6 adjustment layer) over Claude's stills on V4.
Usage: [SEQ=<lecture seq>] [SRC_LEN=<source pair length, frames>] python3 runner/stack_paste.py <source start frame> <bin name> [only-start-frame ...]
  1. 64 source: select the V5+V6 pair starting at <source> -> Edit > Copy
  2. per still (from the bin, left to right): 64 target (refuses if V5/V6 not free) -> Edit > Paste -> 64 trim to the still's end
Hands off while it runs (menu automation).
"""
import json, os, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SEQ = os.environ.get("SEQ") or json.load(open(ROOT / "config" / "lecture.json"))["sequence"]; MENU = str(ROOT / "runner" / "menu.sh")
def run(args):
    out = subprocess.run([str(ROOT / "runner" / "run_in_premiere.sh"), "scripts/64_stack_layers.jsx", "120", json.dumps({"seq": SEQ, **args})], capture_output=True, text=True).stdout
    if "\nOK" not in out: raise SystemExit("FAILED: " + out[-600:])
    return out.split("\nOK\n", 1)[1].strip()
def menu(*items): subprocess.run([MENU, *items], check=True, capture_output=True); time.sleep(0.6)
src, binname, only = int(sys.argv[1]), sys.argv[2], {int(x) for x in sys.argv[3:]}
targets = []
for line in run({"mode": "targets", "bin": binname}).splitlines():
    s, e, state = line.split()[:3]
    if only and int(s) not in only: continue
    if state != "free": print("SKIP busy", line); continue
    targets.append((int(s), int(e)))
print(run({"mode": "source", "at": src})); src_len = int(os.environ.get("SRC_LEN", "133"))
menu("Window", "Timelines", SEQ); menu("Edit", "Copy")
for s, e in targets:
    print(run({"mode": "target", "frame": s, "len": min(src_len, e - s)}), flush=True)
    menu("Window", "Timelines", SEQ); menu("Edit", "Paste"); time.sleep(0.8)
    print("  trim", run({"mode": "trim", "start": s, "end": e}), flush=True)
print("DONE", len(targets))
