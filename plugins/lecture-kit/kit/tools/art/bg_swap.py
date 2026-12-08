#!/usr/bin/env python3
"""Swap the V2 image in each Background Plate nest from a plan file.
Usage: python3 tools/art/bg_swap.py tools/art/bg_plan_L2.json [--dry] [only overlay numbers...]
Plan: {"root": folder, "lecture": "L2", "plan": [[overlay, relative file, reason, {optional "scale", "pos"}], ...]}"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parents[2]
P = json.load(open(sys.argv[1])); dry = "--dry" in sys.argv; only = [x for x in sys.argv[2:] if x != "--dry"]
lec = P.get("lecture", "L2"); items = []
for row in P["plan"]:
    n, f = row[0], row[1]; extra = row[3] if len(row) > 3 else {}
    if only and n not in only: continue
    path = P["root"] + f; w, h = Image.open(path).size
    items.append({"nest": f"Background Plate - {lec} {n}", "file": path, "w": w, "h": h, **extra})
args = {"bin": f"{lec} BG Plates (Claude)", "label": 7, "over": 1.08, "items": items, "dryRun": dry}
out = subprocess.run([str(ROOT / "runner/run_in_premiere.sh"), "scripts/65_swap_plate_image.jsx", "600", json.dumps(args)], capture_output=True, text=True).stdout
print(out.split("\nOK\n", 1)[-1].strip() if "\nOK" in out else "FAILED: " + out[-800:])
