#!/usr/bin/env python3
"""
Replace the book TITLE in the attribution line (text nest V8) of the given text nests, keeping its styling.
The attribution is one text layer with two styles: white "Montesquieu, " + gold small-caps “Title”. A plain ⌘A/⌘V
would make the whole line one style, so instead: double-click the line (edit mode) -> ⌘↑ (start of text) ->
→ × len(PREFIX) -> ⇧→ × 160 (select to the end) -> ⌘V. The pasted title takes the style of the first selected
character (the gold opening quote).
Usage: python3 runner/paste_attribution.py "<title incl. quotes>" "Text - L3 05" "Text - L3 06" ...
Check: renders the nest and reports the attribution's lines and how much of it is gold. Hands off while it runs.
"""
import json, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "runner")); sys.path.insert(0, str(ROOT / "quotes"))
import paste_all as PA
from measure_lines import read_png_rgba

PREFIX = "Montesquieu, "
SHOW_AT = 600

def attribution_rows(f):
    """rows (y0, y1) and x-extent of ink below the center (the attribution), plus the share of gold pixels"""
    w, h, bpp, rows = read_png_rgba(f)
    ys, xs, gold, ink = [], [], 0, 0
    for y in range(1300, min(h, 1900)):
        r = rows[y]
        for x in range(0, w, 2):
            R, G, B = r[x * bpp], r[x * bpp + 1], r[x * bpp + 2]
            if R + G + B > 240:
                ink += 1; ys.append(y); xs.append(x)
                if R - B > 50: gold += 1
    if not ys: return None
    return {"y0": min(ys), "y1": max(ys), "x0": min(xs), "x1": max(xs), "gold_share": round(gold / ink, 2)}

def keys(script):
    subprocess.run(["osascript", "-e", f'tell application "System Events"\n{script}\nend tell'], check=True)

def main():
    title, nests = sys.argv[1], sys.argv[2:]
    first = True
    for nest in nests:
        hidden = PA.run("28_prepare_card.jsx", {"nest": nest, "layer": "V8", "frame": SHOW_AT, "isolate": True}).split("hidden:")[-1]
        hidden = [x for x in hidden.split(",") if x]
        try:
            if first: PA.locate_monitor(); first = False
            before = attribution_rows(PA.render(nest, SHOW_AT))
            if not before: raise RuntimeError(f"{nest}: no attribution visible")
            PA.run("28_prepare_card.jsx", {"nest": nest, "layer": "V8", "frame": SHOW_AT, "isolate": False})
            # click on the attribution's first line, right of centre (inside the gold title)
            y = PA.PM_Y0 + (before["y0"] + 30) * PA.PM_S
            x = PA.PM_X0 + (before["x0"] + (before["x1"] - before["x0"]) * 0.7) * PA.PM_S
            subprocess.run(["pbcopy"], input=title.encode("utf-8"), env={"LANG": "en_US.UTF-8"}, check=True)
            subprocess.run(["osascript", "-e", 'tell application "System Events" to set frontmost of (first process whose name contains "Premiere") to true'])
            time.sleep(0.4)
            subprocess.run(["osascript", "-l", "JavaScript", "-e", f"""
ObjC.import('CoreGraphics'); var p = $.CGPointMake({x:.0f}, {y:.0f});
$.CGEventPost(0, $.CGEventCreateMouseEvent(null, 5, p, 0)); delay(0.15);
for (var n = 1; n <= 2; n++) {{
  var d = $.CGEventCreateMouseEvent(null, 1, p, 0); $.CGEventSetIntegerValueField(d, 1, n); $.CGEventPost(0, d);
  var u = $.CGEventCreateMouseEvent(null, 2, p, 0); $.CGEventSetIntegerValueField(u, 1, n); $.CGEventPost(0, u);
  delay(0.05);
}} 'ok'"""], check=True, capture_output=True)
            time.sleep(0.6)
            # Premiere's text editor ignores ⌘↑ / ⇧⌘↓ (tested 2026-12-02): use ⌘A then ← (caret to the start),
            # → past the prefix, then ⇧→ more times than there are characters (extra presses at the end are harmless)
            keys("keystroke \"a\" using command down\ndelay 0.3\nkey code 123\ndelay 0.2\n" +
                 "\n".join(["key code 124\ndelay 0.03"] * len(PREFIX)) + "\n" +
                 "\n".join(["key code 124 using shift down\ndelay 0.01"] * 160) +
                 "\ndelay 0.3\nkeystroke \"v\" using command down\ndelay 0.6\nkey code 53")
            time.sleep(0.8)
            after = attribution_rows(PA.render(nest, SHOW_AT))
            print(f"{nest}: before {before} -> after {after}", flush=True)
            if not after or after["gold_share"] < 0.4: raise RuntimeError(f"{nest}: attribution looks wrong after paste: {after}")
        finally:
            if hidden: PA.run("30_unhide.jsx", {"nest": nest, "layers": hidden})
    print("ATTRIBUTIONS DONE")

if __name__ == "__main__":
    main()
