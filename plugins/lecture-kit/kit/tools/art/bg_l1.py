#!/usr/bin/env python3
"""L1 background plates: one plate nest per overlay, image from tools/art/bg_plan_L1.json.
Usage: python3 tools/art/bg_l1.py [ids...] [--dry]      (no ids = every row in the plan)
Per overlay group (contiguous V11 plate pieces under one text nest; F02 splits into F02a/F02b):
  1. 83: clone its current plate nest -> "Background Plate - L1 <id>", internal zoom made static
  2. 65: V2 image -> plan file, scale/pos from the plan's crop (centre cx, cy)
  3. HANDS OFF: Replace With Clip (From Bin) on each V11 piece (resets in points to 0; keys stay put)
  4. 78: visible zoom keyed on the pieces: 112 + 0.0179/f x length (max 135) -> 112 over the whole group
"""
import json, math, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "runner"))
import rebuild_overlay as R
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SEQ = "HOC_MON01_L01_ROUGH-CUT_1.2"; W, H = 3840, 2160; RATE = 25 / 1399
args = [a for a in sys.argv[1:] if not a.startswith("--")]; DRY = "--dry" in sys.argv
plan = json.load(open(os.path.join(os.path.dirname(__file__), "bg_plan_L1.json")))

def groups():
    rows = [l.split("\t") for l in R.run("50_overlay_sources.jsx", {"seq": SEQ, "tracks": [10, 12]}).splitlines() if l.startswith("V")]
    v11 = sorted((int(r[1]), int(r[2]), r[5]) for r in rows if r[0] == "V11" and "Plate" in r[5] and int(r[1]) < 61000)
    v13 = sorted((int(r[1]), int(r[2]), r[5]) for r in rows if r[0] == "V13" and int(r[1]) < 61000)
    out = {}
    for s, e, n in v13:
        oid = n.replace("Text - L1 ", "").replace(" v2", "")
        if not oid.startswith("F"): continue
        out.setdefault(oid, [s, e]); out[oid][1] = max(out[oid][1], e)
    res = {}
    for oid, (s, e) in out.items():
        ps = [p for p in v11 if p[0] < e and p[1] > s]
        runs = []
        for p in ps:
            if runs and runs[-1][-1][1] == p[0]: runs[-1].append(p)
            else: runs.append([p])
        if len(runs) == 1: res[oid] = runs[0]
        else:
            for k, r in enumerate(runs): res[oid + "ab"[k]] = r
    return res

def place(f, o):
    w, h = Image.open(f).size
    c = o.get("crop", 1.0); fill = max(W / w, H / h)
    sc = math.ceil(fill * 100 * max(1.08, 1 / c))
    sw, sh = w * sc / 100, h * sc / 100
    def ax(cn, s, F): v = 0.5 + (0.5 - cn) * s / F; m = (s - F) / (2 * F); return round(min(max(v, 0.5 - m), 0.5 + m), 4)
    return w, h, sc, [ax(o.get("cx", .5), sw, W), ax(o.get("cy", .5), sh, H)]

G = groups()
for oid, f, why, o in plan["plan"]:
    if args and oid not in args: continue
    if oid not in G: print("NO GROUP", oid); continue
    ps = G[oid]; src = ps[0][2]; name = "Background Plate - L1 " + oid; path = plan["root"] + f
    w, h, sc, pos = place(path, o); s0, e1 = ps[0][0], ps[-1][1]; span = e1 - s0
    zf = round(min(135, 112 + RATE * span), 2)
    print(f"== {oid}: {len(ps)} pieces {s0}-{e1} from '{src}' -> '{name}', scale {sc} pos {pos}, zoom {zf}->112 | {why}")
    if DRY: continue
    if src != name:
        print(R.run("83_plate_nest_for_overlay.jsx", {"src": src, "name": name}))
        print(R.run("65_swap_plate_image.jsx", {"bin": "L01 BG Plates (Claude)", "label": 7, "items": [{"nest": name, "file": path, "w": w, "h": h, "scale": sc, "pos": pos}]}, 300))
        print(R.run("39_close_other_sequences.jsx", {"keep": SEQ}, 600))
        print("HANDS OFF: replace plate pieces")
        for p in ps:
            print(R.run("08_select_for_replace.jsx", {"track": 10, "startFrame": p[0], "itemName": name}))
            R.menu("Window", "Timelines", SEQ); R.menu("Clip", "Replace With Clip", "From Bin"); time.sleep(1.5)
        chk = [l for l in R.run("50_overlay_sources.jsx", {"seq": SEQ, "tracks": [10]}).splitlines() if l.startswith("V11")]
        now = [l.split("\t") for l in chk if s0 <= int(l.split("\t")[1]) < e1]
        bad = [n for n in now if n[5] != name]
        if bad or [(int(n[1]), int(n[2])) for n in now] != [(p[0], p[1]) for p in ps]: raise SystemExit(f"{oid}: replace check failed {now}")
    print(R.run("78_bg_continue.jsx", {"seq": SEQ, "from": s0 - 1, "to": ps[-1][0] + 1, "bgTrack": 10, "step": 12,
                                       "span": span, "zFrom": zf, "zTo": 112, "firstStart": s0}, 300))
