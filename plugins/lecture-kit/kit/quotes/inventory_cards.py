#!/usr/bin/env python3
"""
inventory_cards.py — for overlays someone else built (e.g. L1, built by hand): find which card layer shows when.
Input: a TSV of overlays "<text nest>\t<timeline start>\t<timeline end>" (each piece shows nest 0..end-start)
       (make it with scripts/50_overlay_sources.jsx: V13 rows -> source name, start, end).
For each nest: reads its layers (13_inspect_nest.jsx), and for every card layer (V4, V5, V6) whose clip overlaps the
shown range, solo-renders it every STEP frames (31_solo_layer_frames.jsx) and measures text ink (ink.py).
Writes quotes/L<n>_inventory.json: per nest, per layer, [frame, ink] samples and the visible window (ink >= 60% of max).
Usage: python3 quotes/inventory_cards.py <overlays.tsv> [STEP=72]
Changes nothing in the project (track mutes are restored by 31). Takes a while: ~1 s per rendered frame.
"""
import json, re, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "runner")); sys.path.insert(0, str(ROOT / "quotes"))
import paste_all as PA
import lecture as LEC
from ink import ink

CARD_LAYERS = ("V4", "V5", "V6")

def run_full(script, args, timeout=120):
    """like paste_all.run, but returns the script's whole output (PA.run keeps only the last line)"""
    import subprocess
    out = subprocess.run([str(ROOT / "runner" / "run_in_premiere.sh"), f"scripts/{script}", str(timeout), json.dumps(args)],
                         cwd=ROOT, capture_output=True, text=True).stdout
    if "\n\nOK" not in out: raise RuntimeError(f"{script} failed: {out.strip()[-400:]}")
    return out.split("\n\nOK", 1)[1]

def layers_of(nest):
    out = run_full("13_inspect_nest.jsx", {"name": nest})
    res = {}
    for m in re.finditer(r"^(V\d+) '([^']*)' f(-?\d+)-f(\d+)", out, re.M):
        res.setdefault(m.group(1), []).append({"name": m.group(2), "start": int(m.group(3)), "end": int(m.group(4))})
    return res

def solo(nest, layer, frames):
    safe = re.sub(r"[^A-Za-z0-9]+", "_", nest)
    files = [ROOT / "inspection" / "frames" / f"solo_{safe}_{layer}_f{f}.png.png" for f in frames]
    for p in files:
        if p.exists(): p.unlink()
    PA.run("31_solo_layer_frames.jsx", {"nest": nest, "layer": layer, "frames": frames, "back": LEC.SEQ})
    for p in files:
        for _ in range(60):
            if p.exists() and p.stat().st_size > 0: break
            time.sleep(0.5)
    time.sleep(0.5)
    return [(f, ink(p) if p.exists() else -1) for f, p in zip(frames, files)]

def main():
    tsv, step = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 72
    out_path = LEC.qfile("inventory.json")
    inv = json.loads(out_path.read_text()) if out_path.exists() else {}
    for line in Path(tsv).read_text().splitlines():
        nest, s, e = line.split("\t")[:3]
        D = int(e) - int(s)
        if nest in inv: print(f"{nest}: done already"); continue
        lay = layers_of(nest)
        rec = {"timeline": [int(s), int(e)], "shows": [0, D], "layers": {}}
        for L in CARD_LAYERS:
            for clip in lay.get(L, []):
                a, b = max(clip["start"], 0), min(clip["end"], D)
                if b - a < 12: continue
                frames = sorted(set(list(range(a + 12, b - 6, step)) + [b - 6]))
                samples = solo(nest, L, frames)
                mx = max(v for _, v in samples) if samples else 0
                vis = [f for f, v in samples if mx > 0 and v >= 0.6 * mx]
                rec["layers"].setdefault(L, []).append({"clip": clip, "samples": samples, "max_ink": mx,
                                                       "visible": [vis[0], vis[-1]] if vis else None})
                print(f"{nest} {L} {clip['name']} f{a}-{b}: max ink {mx}, visible {vis[:1]}..{vis[-1:]}", flush=True)
        inv[nest] = rec
        out_path.write_text(json.dumps(inv, indent=1))
    print(f"INVENTORY DONE -> {out_path}")

if __name__ == "__main__":
    main()
