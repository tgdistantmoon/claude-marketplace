#!/usr/bin/env python3
"""Tile images side by side at a common height (red gutters) for one-shot visual review.
Usage: python3 sheet.py out.jpg a.jpg b.jpg ... [--h 900]"""
import sys
from PIL import Image

args = sys.argv[1:]
H = 900
if "--h" in args:
    i = args.index("--h"); H = int(args[i + 1]); del args[i:i + 2]
out, files = args[0], args[1:]
ims = [Image.open(f).convert("RGB") for f in files]
ims = [im.resize((int(im.width * H / im.height), H)) for im in ims]
sheet = Image.new("RGB", (sum(im.width for im in ims) + 10 * len(ims), H), (255, 0, 0))
x = 0
for im in ims:
    sheet.paste(im, (x, 0)); x += im.width + 10
sheet.save(out, quality=85)
print(out, sheet.size)
