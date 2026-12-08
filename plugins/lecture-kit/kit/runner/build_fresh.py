#!/usr/bin/env python3
"""Build a lecture's overlays from a fresh plan, unattended (2026-12-07, L1 in ROUGH-CUT_1.2).

Usage:
  python3 runner/build_fresh.py spec  <plan.json> <spec_out.json>        # timing + pauses + plates -> spec (needs Premiere, no menus)
  python3 runner/build_fresh.py clear <spec.json> [--do]                  # remove the old quote overlays (dry run without --do)
  python3 runner/build_fresh.py build <spec.json> [first_n] [last_n]      # HANDS OFF: rebuild_overlay.py for each overlay, in order
Log: inspection/build_fresh.log. Stops at the first failure; re-running skips overlays already placed (V13 key check).

Timing (sample geometry): text sharp on his first word (in_start = first card in - 224); out starts as he finishes the
last card (out_end = last card out + 107). Card change E (next card fully on): the longest pause (< -40 dB, >= 5 f) in
the dialogue between the two cards; the outgoing card's fade-out ends at the pause start (E = pause start + 65). Split
halves of one quote read straight through (gap < 2 s): crossfade centred on the join (E = previous out + 100).
"""
import json, math, os, struct, subprocess, sys, time, wave
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUN = os.path.join(ROOT, "runner", "run_in_premiere.sh")
LOG = os.path.join(ROOT, "inspection", "build_fresh.log")
SCRATCH = "/private/tmp/claude-501/build_fresh"; os.makedirs(SCRATCH, exist_ok=True)
SEQ = "HOC_MON01_L01_ROUGH-CUT_1.2"

def log(msg):
    line = time.strftime("%H:%M:%S ") + msg; print(line, flush=True)
    open(LOG, "a").write(line + "\n")

def run(script, args, timeout=300):
    r = subprocess.run([RUN, os.path.join("scripts", script), str(timeout), json.dumps(args)], cwd=ROOT, capture_output=True, text=True)
    out = r.stdout.strip().splitlines(); body = "\n".join(out[4:]) if len(out) > 4 else r.stdout
    if r.returncode != 0 or body.startswith("ERROR"): raise RuntimeError(f"{script}: {r.stdout}\n{r.stderr}")
    return body

def pauses(a, b):
    """quiet runs (start, end) in the dialogue between timeline frames a and b"""
    wav = os.path.join(SCRATCH, f"vo_{a}_{b}.wav")
    run("67_export_track_audio.jsx", {"from": a, "to": b, "tracks": [1], "out": wav}, 300)
    w = wave.open(wav); sr = w.getframerate(); ch = w.getnchannels(); d = w.readframes(w.getnframes())
    s = struct.unpack("<%dh" % (len(d) // 2), d)[::ch]; spf = sr * 1001 / 24000
    db = []
    for f in range(int(len(s) / spf)):
        seg = s[int(f * spf):int((f + 1) * spf)]
        r = math.sqrt(sum(x * x for x in seg) / len(seg)) if seg else 0
        db.append(20 * math.log10(r / 32768 + 1e-9))
    out, run0 = [], None
    for i, v in enumerate(db + [0]):
        if v < -40: run0 = i if run0 is None else run0
        else:
            if run0 is not None and i - run0 >= 5: out.append((a + run0, a + i))
            run0 = None
    return out

def make_spec(plan_path, out_path):
    plan = json.load(open(plan_path))
    run("39_close_other_sequences.jsx", {"keep": SEQ})   # 67 renders the ACTIVE sequence
    # plates: the old overlay's plate at that spot, else the next unused one (no repeat of the previous overlay's plate)
    rows = [l.split("\t") for l in run("50_overlay_sources.jsx", {"tracks": [10]}).splitlines() if l.startswith("V11")]
    old = [(int(r[1]), int(r[2]), r[5]) for r in rows if "Background Plate" in r[5] and 4000 < int(r[1]) < 56000]
    allp = sorted({p for _, _, p in old}, key=lambda p: int(p.split()[-1]))
    spec = {"seq": SEQ, "sample_v13": 61822, "sample_nest": "Text - L1 13", "scratch": 66000, "lecture_config": "config/lecture_L1.json", "overlays": []}
    used, recent = {}, []
    for o in plan["overlays"]:
        cs = o["cards"]; ins = cs[0]["t"]["in"] - 224; oute = cs[-1]["t"]["out"] + 107
        if oute - ins > 1708:   # longer than the sample stack (GROW not supported): start the out a little early
            log(f"spec F{o['n']:02d}: {oute - ins - 1708} f too long for the sample; out starts that much before he finishes")
            oute = ins + 1708
        # Caleb 077/110: no repeated or over-used backgrounds. Least-used plate, none of the last 3; ties: the old plate here
        here = next((p for a, b, p in old if a <= cs[0]["t"]["in"] <= b), None)
        ok = [p for p in allp if p not in recent[-3:]] or allp
        plate = min(ok, key=lambda p: (used.get(p, 0), p != here, allp.index(p)))
        used[plate] = used.get(plate, 0) + 1; recent.append(plate)
        changes = []
        for c0, c1 in zip(cs, cs[1:]):
            po, ni = c0["t"]["out"], c1["t"]["in"]
            if ni - po < 48: E = po + 100; why = "read straight through: crossfade on the join"
            else:
                ps = pauses(po - 6, ni + 6); ps = [p for p in ps if p[0] >= po - 6 and p[1] <= ni + 6]
                if ps:
                    p = max(ps, key=lambda p: p[1] - p[0]); E = p[0] + 65; why = f"pause {p[0]}-{p[1]} ({p[1] - p[0]} f)"
                else: E = ni - 5; why = "no pause found: just before the next card"
                E = max(E, po + 159)   # outgoing fade (E-159..E-65) never starts before he finishes; E = min(E, ni + 20)
            if E > oute - 175:   # the shrink must fit after the change (rebuild_overlay SAFE_B): change a little earlier
                why += f"; moved {E - (oute - 175)} f earlier to fit"; E = oute - 175
            changes.append(E); c1["why"] = why
        spec["overlays"].append({"id": f"F{o['n']:02d}", "nest": f"Text - L1 F{o['n']:02d}", "old_from": 0, "old_to": 0,
                                 "in_start": ins, "out_end": oute, "plate": plate, "changes": changes,
                                 "cards": [{"text": "\n".join(c["lines"]), "id": c["id"], "why": c.get("why", "")} for c in cs]})
        log(f"spec F{o['n']:02d}: in {ins} out {oute} plate {plate.split()[-1]} changes {changes} {[c.get('why', '') for c in cs[1:]]}")
    json.dump(spec, open(out_path, "w"), indent=1, ensure_ascii=False)
    log(f"spec written: {out_path} ({len(spec['overlays'])} overlays)")
    bad = []
    for ov in spec["overlays"]:   # every layout/length guard, before anything is built
        r = subprocess.run(["python3", "runner/rebuild_overlay.py", out_path, ov["id"], "--dry"], cwd=ROOT, capture_output=True, text=True)
        if "layout ok" not in r.stdout: bad.append(ov["id"]); log(f"DRY FAIL {ov['id']}: {(r.stdout + r.stderr).strip()[-300:]}")
    log("dry run: all overlays pass" if not bad else f"dry run: {len(bad)} overlay(s) need a fix: {bad}")

def clear(spec_path, do):
    a, b = 4000, 56000   # quote overlays only: L1 01/02 question cards (2048-3950) and the sample (61825) stay
    r1 = run("73_remove_range.jsx", {"seq": SEQ, "tracks": [10, 11, 12, 13], "from": a, "to": b, "dryRun": not do})
    r2 = run("73_remove_range.jsx", {"seq": SEQ, "tracks": [9], "from": a, "to": b, "name": "text scaling", "dryRun": not do})
    n = (r1 + "\n" + r2).count("removed" if do else "(dry run)")
    log(("CLEARED " if do else "DRY clear: would remove ") + f"{n} clips (V10 text scaling + V11-V14, {a}-{b})")
    return r1 + "\n" + r2

def placed(ov):
    k = run("54_clip_keys.jsx", {"seq": SEQ, "from": ov["in_start"] - 300, "to": ov["in_start"] + 10, "tracks": [12]})
    firsts = [int(l.split(":")[1].split()[0].split("=")[0]) for l in k.splitlines() if "Motion / Scale:" in l]
    return ov["in_start"] in firsts

def build(spec_path, a=1, b=999):
    spec = json.load(open(spec_path))
    subprocess.Popen(["caffeinate", "-dimsu", "-w", str(os.getpid())])   # keep the Mac awake while this runs
    for ov in spec["overlays"]:
        n = int(ov["id"][1:])
        if not a <= n <= b: continue
        if placed(ov): log(f"{ov['id']} already placed, skipping"); continue
        log(f"{ov['id']} building ({len(ov['cards'])} card(s))")
        r = subprocess.run(["python3", "runner/rebuild_overlay.py", spec_path, ov["id"]], cwd=ROOT, capture_output=True, text=True)
        open(LOG, "a").write(r.stdout[-3000:] + r.stderr[-2000:])
        if r.returncode != 0 or f"== L1 {ov['id']} done" not in r.stdout:
            log(f"{ov['id']} FAILED, stopping. See the log above."); sys.exit(1)
        log(f"{ov['id']} done")
        try: run("77_save_project.jsx", {}, 300); log("project saved")
        except Exception as e: log(f"save failed: {e}")
    log("ALL OVERLAYS DONE")

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "spec": make_spec(sys.argv[2], sys.argv[3])
    elif cmd == "clear": print(clear(sys.argv[2], "--do" in sys.argv))
    elif cmd == "check":   # offline: plan sanity (card counts, gaps) without Premiere
        for o in json.load(open(sys.argv[2]))["overlays"]:
            cs = o["cards"]; g = [c1["t"]["in"] - c0["t"]["out"] for c0, c1 in zip(cs, cs[1:])]
            print(f"F{o['n']:02d} {len(cs)} card(s) in {cs[0]['t']['in'] - 224} out {cs[-1]['t']['out'] + 107} gaps {g}")
    elif cmd == "build": build(sys.argv[2], *(int(x) for x in sys.argv[3:5]))
