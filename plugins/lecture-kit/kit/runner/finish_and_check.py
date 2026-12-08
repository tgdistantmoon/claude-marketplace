#!/usr/bin/env python3
"""After the paste:
 1. finish every middle card (V5/V9): razor + slip so its built-in off animation ends at the next change (35)
 2. hand-off checks: where one text nest hands over to another at a hold cut (L2 19 -> 19b, L2 21 main->b->c->c->d->main),
    render the lecture frame just before and just after the cut and compare the text lines (rows + horizontal extents).
 3. (placement is checked during the paste itself)
"""
import json, subprocess, sys, time, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "quotes"))
from line_extents import extents
R = str(ROOT / "runner" / "run_in_premiere.sh")
sys.path.insert(0, str(ROOT / "quotes")); import lecture as LEC
SEQ = LEC.SEQ

def run(script, args, timeout=180):
    out = subprocess.run([R, f"scripts/{script}", str(timeout), json.dumps(args)], cwd=ROOT, capture_output=True, text=True).stdout
    if "\n\nOK" not in out: raise RuntimeError(f"{script} failed: {out.strip()[-500:]}")
    return out.strip().splitlines()[-1]

def render(name, frame):
    f = ROOT / "inspection" / "frames" / (re.sub(r"[^A-Za-z0-9]+", "_", name) + f"_f{frame}.png.png")
    if f.exists(): f.unlink()
    run("18_export_nest_frames.jsx", {"name": name, "frames": [frame], "back": SEQ})
    last = -1
    for _ in range(80):
        if f.exists():
            sz = f.stat().st_size
            if sz > 0 and sz == last: break
            last = sz
        time.sleep(0.5)
    return f

def lines_of(f):
    for _ in range(5):
        try: return extents(f)
        except Exception: time.sleep(1)
    raise RuntimeError(f"cannot read {f}")

def main():
    plan = json.load(open(LEC.qfile("cards2.json"), encoding="utf-8"))["nests"]
    print("== 1. finish middle cards", flush=True)
    for nd in plan:
        for c in nd["cards"]:
            if c["layer"] in ("V5", "V9") and not c.get("static"):
                print("  ", run("35_finish_middle.jsx", {"nest": nd["nest"], "layer": c["layer"], "on_T": c["on_T"], "off_T": c["off_T"]}), flush=True)
    run("18_export_nest_frames.jsx", {"name": SEQ, "frames": [0], "back": SEQ})      # back to the lecture timeline

    print("== 2. hand-off checks: text-only nest renders on both sides of every nest switch (from <PFX>_specials.json)", flush=True)
    import csv
    spec = json.load(open(LEC.qfile("specials.json"), encoding="utf-8")) if LEC.qfile("specials.json").exists() else {}
    rows = {r["overlay"]: r for r in csv.DictReader(open(LEC.qfile("quotes.csv"), encoding="utf-8"))}
    pairs = []
    for ov, sp in spec.get("split_nest", {}).items():
        S, D = int(rows[ov]["stack_start_frame"]), int(rows[ov]["hold_change_frames"])
        seam = S + sp["cut"] + (D if D > 0 else 0); T0 = S + 59
        pairs.append((f"{ov} @{seam}", f"Text - {ov}", seam - T0 - 3, f"Text - {ov}b", 3))
    for ov, sp in spec.get("long", {}).items():
        g = sp["segments"]
        for x, y in zip(g, g[1:]):
            if x["nest"] == y["nest"] and x["nest_from"] == y["nest_from"]: continue      # same nest region repeated: identical by definition
            pairs.append((f"{ov} @{y['from']}", x["nest"], x["nest_from"] + x["to"] - x["from"] - 3, y["nest"], y["nest_from"] + 3))
    bad = 0
    for d, na, fa, nb, fb in pairs:
        A, B = lines_of(render(na, fa)), lines_of(render(nb, fb))
        same = len(A) == len(B) and all(abs(x["rows"][0] - y["rows"][0]) <= 2 and abs(x["x0"] - y["x0"]) <= 8 and abs(x["x1"] - y["x1"]) <= 8 for x, y in zip(A, B))
        print(f"   {d}: {'MATCH' if same else 'DIFF '} {len(A)} -> {len(B)} lines", flush=True)
        if not same: bad += 1; print("      before:", A, "\n      after: ", B)
    run("18_export_nest_frames.jsx", {"name": SEQ, "frames": [0], "back": SEQ})
    print("== 3. per-card placement & width", flush=True)
    items = json.load(open(LEC.qfile("paste_list2.json"), encoding="utf-8"))
    # (placement is verified card by card during the paste: bottom line top within 2 px of the center rule)
    print(f"hand-off problems: {bad}")

if __name__ == "__main__":
    main()
