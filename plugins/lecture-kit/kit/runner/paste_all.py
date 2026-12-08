#!/usr/bin/env python3
"""Hands-off paste of every quote card in quotes/L2_paste_list.json.
Per card: isolate + select + park (28) -> render & measure placeholder -> double-click/⌘A/⌘V (paste_text.sh)
-> render & measure: text must have changed -> shift so the bottom line's top is at row 1052 (29) -> re-measure
-> unhide other cards (30). Stops at the first failure. Usage: paste_all.py [start_index] [end_index]"""
import json, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
R = str(ROOT / "runner" / "run_in_premiere.sh")
sys.path.insert(0, str(ROOT / "quotes"))
from measure_lines import text_lines
from ink import ink
SEQ_BACK = None
# Program Monitor geometry (screen POINTS): video origin + scale per nest pixel. Measured at the start of every run
# with quotes/find_monitor.py (any panel layout, main display). These L2-workspace values are only a fallback.
PM_X0, PM_Y0, PM_S = (3300 + 69 * 1.5) / 2, (200 + 25 * 1.5) / 2, 0.2505 * 1.5 / 2

def locate_monitor():
    """a text nest must be open in the Program Monitor (its video area is pure black)"""
    global PM_X0, PM_Y0, PM_S
    import find_monitor
    subprocess.run(["osascript", "-e", 'tell application "System Events" to set frontmost of (first process whose name contains "Premiere") to true'])
    time.sleep(1.5)
    g = find_monitor.find(3840)
    if not (1.70 < g["aspect"] < 1.86): raise RuntimeError(f"Program Monitor not found reliably: {g}")
    PM_X0, PM_Y0, PM_S = g["x0"], g["y0"], g["scale"]
    print(f"Program Monitor video area: x {PM_X0:.0f}, y {PM_Y0:.0f} pt, {3840 * PM_S:.0f} pt wide", flush=True)
TARGET_TOP = 1052

def run(script, args, timeout=120):
    out = subprocess.run([R, f"scripts/{script}", str(timeout), json.dumps(args)], cwd=ROOT, capture_output=True, text=True).stdout
    if "\n\nOK" not in out: raise RuntimeError(f"{script} failed: {out.strip()[-400:]}")
    return out.strip().splitlines()[-1]

def render(nest, frame):
    import re
    f = ROOT / "inspection" / "frames" / (re.sub(r"[^A-Za-z0-9]+", "_", nest) + f"_f{frame}.png.png")
    if f.exists(): f.unlink()                      # never read a stale render
    run("18_export_nest_frames.jsx", {"name": nest, "frames": [frame], "back": nest})
    last = -1
    for _ in range(80):                            # wait until the file exists and its size has stopped changing
        if f.exists():
            sz = f.stat().st_size
            if sz > 0 and sz == last: break
            last = sz
        time.sleep(0.5)
    if not f.exists(): raise RuntimeError(f"render of {nest} @{frame} never appeared")
    return f

def measure(f):
    for attempt in range(5):                       # sips can fail on a file that is still being finalised
        try:
            return ink(f), text_lines(f, max_y=0.85)[1]   # attribution (V8) is hidden while measuring, so tall unplaced cards can be read lower down
        except Exception:
            time.sleep(1.0)
    raise RuntimeError(f"could not read {f.name}")

def main():
    import os
    import lecture as LEC
    items = json.load(open(ROOT / "quotes" / os.environ["PASTE_LIST"], encoding="utf-8")) if os.environ.get("PASTE_LIST") else json.load(open(LEC.qfile("paste_list2.json"), encoding="utf-8"))
    # GROUND RULE guard (2026-12-03, after L2 04/19b/25 nearly got re-pasted): refuse cards in nests the editor styled
    # by hand (config "hand_styled") unless that nest is named in ALLOW_HAND="Text - L2 04,..." after the editor said yes.
    allow = {n.strip() for n in os.environ.get("ALLOW_HAND", "").split(",") if n.strip()}
    blocked = sorted({it["nest"] for it in items if it["nest"] in LEC.HAND_STYLED and it["nest"] not in allow})
    if blocked: raise SystemExit(f"REFUSED: hand-styled card(s) in the paste list: {', '.join(blocked)}. Ask the editor; "
                                 f"if they agree, re-run with ALLOW_HAND=\"{','.join(blocked)}\".")
    a = int(sys.argv[1]) if len(sys.argv) > 1 else 0; b = int(sys.argv[2]) if len(sys.argv) > 2 else len(items)
    log = open(ROOT / "inspection" / "paste_log.txt", "a")
    for i in range(a, b):
        it = items[i]; nest, layer, fr = it["nest"], it["layer"], it["show_at"]
        tag = f'[{i}] {nest} {layer} q{it["quote"]}'
        if i == a:   # find the monitor BEFORE isolating: a failure here used to leave the nest's other layers disabled (L2 19b, 2026-12-03)
            run("28_prepare_card.jsx", {"nest": nest, "layer": layer, "frame": fr, "isolate": False}); locate_monitor()
        hidden = run("28_prepare_card.jsx", {"nest": nest, "layer": layer, "frame": fr, "isolate": True}).split("hidden:")[-1]
        hidden = [h for h in hidden.split(",") if h]
        try:
            f0 = render(nest, fr); ink0, lines0 = measure(f0)
            if not lines0: raise RuntimeError(f"{tag}: card not visible at nest frame {fr}")
            ymid = (lines0[0][0] + lines0[-1][1]) / 2
            x, y = PM_X0 + 1920 * PM_S, PM_Y0 + ymid * PM_S
            run("28_prepare_card.jsx", {"nest": nest, "layer": layer, "frame": fr, "isolate": False})
            text = it["text"]
            for attempt in range(int(os.environ.get("PASTE_TRIES", 4))):   # if a line is wider than the box, re-break narrower and paste again (L1 hand-built boxes vary: PASTE_TRIES=10 PASTE_STEP=80)
                subprocess.run([str(ROOT / "runner" / "paste_text.sh"), f"{x:.0f}", f"{y:.0f}", text], check=True)
                time.sleep(0.8)
                f1 = render(nest, fr); ink1, lines1 = measure(f1)
                want = len(text.split("\n"))
                if "\n" not in it["text"] or len(lines1) == want: break
                import plan_text as PT
                narrower = PT.MAX_CHARS - int(os.environ.get("PASTE_STEP", 60)) * (attempt + 1)
                text = "\n".join(PT.balanced(" ".join(it["text"].split()), narrower))
                msg = f"{tag}: rendered {len(lines1)} lines (planned {want}) -> re-broken at {narrower} est px"
                print(msg, flush=True); log.write(msg + "\n"); log.flush()
                # click position: re-measure the (now overflowing) text block
                ymid = (lines1[0][0] + lines1[-1][1]) / 2; y = PM_Y0 + ymid * PM_S
            it = dict(it, text=text)
            expected = len(it["text"].split("\n")) if "\n" in it["text"] else None
            if not lines1: raise RuntimeError(f"{tag}: card not visible after paste")
            if abs(ink1 - ink0) < 30 and not (expected and len(lines1) == expected):
                raise RuntimeError(f"{tag}: text did not change (ink {ink0} -> {ink1})")
            if expected and len(lines1) != expected:
                raise RuntimeError(f"{tag}: expected {expected} lines, rendered {len(lines1)} (line breaks not as planned)")
            lines2 = lines1
            # tall cards (6+ lines) sit one line lower: second-to-last line on the center line (user, 2026-12-02)
            target = TARGET_TOP + (117 if len(lines1) >= 6 else 0)
            for _ in range(4):                     # long quotes can run below the measured area: repeat until it lands
                dy = target - lines2[-1][0]
                if abs(dy) <= 2: break
                run("29_shift_text.jsx", {"nest": nest, "layer": layer, "dy": dy, "at": fr})
                f2 = render(nest, fr); _, lines2 = measure(f2)
            ok = lines2 and abs(lines2[-1][0] - target) <= 2
            msg = f"{tag}: pasted, {len(lines2)} line(s), bottom line top {lines2[-1][0] if lines2 else None}" + ("" if ok else "  <-- PLACEMENT OFF")
            print(msg, flush=True); log.write(msg + "\n"); log.flush()
            if not ok: raise RuntimeError(msg)
        finally:
            if hidden: run("30_unhide.jsx", {"nest": nest, "layers": hidden})
    print("ALL CARDS DONE", flush=True)

if __name__ == "__main__":
    main()
