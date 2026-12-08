#!/usr/bin/env python3
"""Rebuild one hand-built overlay from the sample overlay, keeping its on-screen timing (L1 layout, 2026-12-07).

Usage: python3 runner/rebuild_overlay.py <spec.json> <id> [--dry]
Spec entry: {id, old_from, old_to, in_start, out_end, plate, cards:[{text}], changes:[E timeline frames], flatten_in}
  in_start / out_end = the old overlay's first / last V13 Motion Scale key (timeline frames).
  changes = timeline frame where each next card must be fully on (len = cards - 1).
Config (top of spec file): seq, sample_v13 (start frame of the sample's V13 clip), sample_nest, scratch, lecture_config.

Steps (HANDS OFF during 4, 5, 8, 11):
 1 clone the sample text nest -> "Text - L1 <id> R"
 2 card layout inside the nest (clip moves only, no keyframes)
 3 nothing at the scratch area?  4 copy the sample stack to the scratch area  5 replace V13/V14 nest + V11 plate
 6 shrink the hold (razor two frames in the static hold, remove the middle, close the gap)
 7 remove the old overlay (V11-V14 clips in [old_from, old_to]; V10 only "text scaling" clips)
 8 paste the card text   9 fit edges against the neighbours  10 select scratch stack  11 copy -> paste at target
 12 clear the scratch area  13 (optional) flatten the in-zoom (Caleb: "no movement, just blur")
"""
import json, os, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUN = os.path.join(ROOT, "runner", "run_in_premiere.sh"); MENU = os.path.join(ROOT, "runner", "menu.sh")
# sample geometry, relative to the sample's V13 start (measured on L1's sample, 2026-12-07)
IN_OFF = 175          # V13 first Scale key
OUT_OFF = 1883        # V13 last Scale key
SAFE_A, SAFE_B = 400, 1750   # static hold (nest/stack frames): every cut must fall inside
TRACKS = [9, 10, 11, 12, 13]  # V10..V14 (0-based)

def run(script, args, timeout=300):
    r = subprocess.run([RUN, os.path.join("scripts", script), str(timeout), json.dumps(args)], cwd=ROOT, capture_output=True, text=True)
    out = r.stdout.strip().splitlines()
    body = "\n".join(out[4:]) if len(out) > 4 else r.stdout
    if r.returncode != 0 or body.startswith("ERROR") or "Error" in body.split("\n")[0]:
        raise RuntimeError(f"{script}: {r.stdout}\n{r.stderr}")
    return body

def menu(*items): subprocess.run([MENU, *items], cwd=ROOT, check=True); time.sleep(0.6)

def card_layout_long5(oid, E):
    """5 cards in the editor's LONG sample nest (L1 13 after 2026-12-08, nest end 6205). Clip moves only, no keys edited.
    Layers in that nest: V4 0-1377 card-1 type (off 864-958) | V5 0-1377 duplicate card 1 (disabled + trimmed) |
    middle-card type clips (in 85843; on clip-rel 199-303, hold 303-552, off 552-646): V4 2122, V5 2122, V9 2353 |
    last-card type (on clip-rel 64-198, then holds): V6 1210, V7 1557 (spare copy, disabled).
    Cards: 1 V4@0, 2 V9, 3 V5 copy, 4 V4 copy, 5 V6. E = nest frames where cards 2..5 are fully on."""
    ops, cards = [], []
    if len(E) == 0:   # one card (list / title slide): only V6, moved to the start and held to the end of the nest
        ops = [{"op": "en", "track": t, "start": s, "on": False} for t, s in
               (("V4", 0), ("V5", 0), ("V4", 2122), ("V5", 2122), ("V9", 2353), ("V7", 1557))]
        ops += [{"op": "move", "track": "V6", "start": 1210, "d": -1210}, {"op": "end", "track": "V6", "start": 0, "end": 4600}]
        return ops, [("V6", 450, 0)]
    if len(E) != 4: raise SystemExit(f"{oid}: long5 layout needs exactly 1 or 5 cards")
    def hold(track, vs, r, T, H0, H1, show):
        seg = H1 - H0 - 5; starts = [r]; k = 1
        while T - k * seg > r + 10: starts.append(T - k * seg); k += 1
        starts = [starts[0]] + sorted(starts[1:])
        for st in starts:
            ops.append({"op": "razor", "track": track, "at": st})
            ops.append({"op": "in", "track": track, "start": st, "in": 85843 + max(H0 + 5, H1 - (T - st))})
            cards.append((track, st + 15, show))
    e1, e2, e3, e4 = E
    for a, b in ((e1, e2), (e2, e3), (e3, e4)):
        if b - 159 < a + 20 + 10: raise SystemExit(f"{oid}: card changes {a} and {b} too close")
    s2, s3, s4, s6 = e1 - 303, e2 - 303, e3 - 303, e4 - 198
    # the disabled card-1 duplicate on V5 is trimmed to make room for card 3 (L1 F18-19, 2026-12-08: card 3 at nest 1079)
    v5end = min(1270, s3 - 5)
    if v5end < 300 or s4 < 1377 + 5 or s2 < 0: raise SystemExit(f"{oid}: card starts collide ({s2}, {s3}, {s4})")
    ops += [{"op": "en", "track": "V5", "start": 0, "on": False}, {"op": "end", "track": "V5", "start": 0, "end": v5end},
            {"op": "en", "track": "V7", "start": 1557, "on": False},
            {"op": "move", "track": "V9", "start": 2353, "d": s2 - 2353},
            {"op": "move", "track": "V5", "start": 2122, "d": s3 - 2122},
            {"op": "move", "track": "V4", "start": 2122, "d": s4 - 2122},
            {"op": "move", "track": "V6", "start": 1210, "d": s6 - 1210}]
    r4 = max(300, min(500, e1 - 250))
    if e1 - 159 < r4 + 10: raise SystemExit(f"{oid}: first card change too early (nest {e1})")
    cards.append(("V4", max(250, r4 - 60), 0))
    hold("V4", 0, r4, e1 - 159, 5, 864, 0)
    for tr, vs, e_on, e_next, idx in (("V9", s2, e1, e2, 1), ("V5", s3, e2, e3, 2), ("V4", s4, e3, e4, 3)):
        cards.append((tr, e_on + 8, idx))
        hold(tr, vs, e_on + 20, e_next - 159, 303 + 5, 552, idx)
    cards.append(("V6", e4 + 60, 4))
    return ops, cards

def card_layout(oid, E):
    """Clip moves inside a clone of the sample text nest (V4 card 1, V5 middle card, V6 last card). No keyframes edited.
    Sample nest (L1 13): V4 0-1377 in 85843, off 864-958 | V5 720-2973 in 85843, on 919-1023, off 1272-1366 |
    V6 1231-2368, on 1295-1429 (mask wipe ends with it). E = nest frames where each next card is fully on.
    The outgoing card's fade-out ends 65 f before E (as in the sample). Razored cards are 2 clips: text pasted in both.
    Returns (ops, [(layer, show_at, card index), ...])."""
    n = len(E) + 1
    if n == 1:
        return ([{"op": "en", "track": "V4", "start": 0, "on": False}, {"op": "en", "track": "V5", "start": 720, "on": False},
                 {"op": "move", "track": "V6", "start": 1231, "d": -1231}, {"op": "end", "track": "V6", "start": 0, "end": 2000}],
                [("V6", 450, 0)])
    if n > 3: raise SystemExit(f"{oid}: {n} cards: the sample nest has 3 card layers")
    ops, cards = [], []

    def hold(track, vs, r, T, H0, H1, show):
        """Keep a card fully on from r until its fade-out starts at T (nest frames). The clip's static hold is source
        [H0, H1] (relative to its in 85843; the clip starts at vs). Razor at r, then every <= H1-H0-5 f back from T;
        each piece starts inside the hold (static frames all look the same), the last runs on into the fade-out."""
        seg = H1 - H0 - 5; starts = [r]
        k = 1
        while T - k * seg > r + 10: starts.append(T - k * seg); k += 1
        starts = [starts[0]] + sorted(starts[1:])
        for st in starts:
            ops.append({"op": "razor", "track": track, "at": st})
            ops.append({"op": "in", "track": track, "start": st, "in": 85843 + max(H0 + 5, H1 - (T - st))})
            cards.append((track, st + 15, show))

    e1 = E[0]
    r4 = max(300, min(500, e1 - 250))                 # V4 razor: inside its static hold, before its fade-out
    if e1 - 159 < r4 + 10: raise SystemExit(f"{oid}: first card change too early (nest {e1}): card 1 would pop")
    cards.append(("V4", max(250, r4 - 60), 0))
    hold("V4", 0, r4, e1 - 159, 5, 864, 0)            # V4 static 0-864, off 864-958: fade-out ends at e1-65
    if n == 2:
        e = E[0]; d6 = e - 1429
        ops = [{"op": "en", "track": "V5", "start": 720, "on": False}] + ops + [
            {"op": "move", "track": "V6", "start": 1231, "d": d6}, {"op": "end", "track": "V6", "start": 1231 + d6, "end": 2000}]
        cards.append(("V6", e + 60, 1))
        return ops, cards
    e2 = E[1]; d5 = e1 - 1023; v5s = 720 + d5
    if v5s < 0: raise SystemExit(f"{oid}: card 2 change too early (V5 would start at {v5s})")
    r5 = 1023 + d5 + 20                               # V5 razor just after its fade-in (on 199-303 of the clip)
    if e2 - 159 < r5 + 10: raise SystemExit(f"{oid}: cards 2 and 3 too close ({e2 - e1} f)")
    ops.append({"op": "move", "track": "V5", "start": 720, "d": d5})
    cards.append(("V5", e1 + 8, 1))
    hold("V5", v5s, r5, e2 - 159, 303 + 5, 552, 1)    # V5 hold is clip-relative 303-552 (off 552-646)
    d6 = e2 - 1429
    ops += [{"op": "move", "track": "V6", "start": 1231, "d": d6}, {"op": "end", "track": "V6", "start": 1231 + d6, "end": 2000}]
    cards.append(("V6", e2 + 60, 2))
    return ops, cards

def main():
    spec_path, oid = sys.argv[1], sys.argv[2]; dry = "--dry" in sys.argv
    cfg = json.load(open(spec_path)); ov = next(o for o in cfg["overlays"] if o["id"] == oid)
    global IN_OFF, OUT_OFF, SAFE_B, card_layout
    IN_OFF = cfg.get("in_off", IN_OFF); OUT_OFF = cfg.get("out_off", OUT_OFF); SAFE_B = cfg.get("safe_b", SAFE_B)
    if cfg.get("layout") == "long5": card_layout = card_layout_long5
    seq, S0, X = cfg["seq"], cfg["sample_v13"], cfg["scratch"]
    nest = ov.get("nest") or f"Text - L1 {oid} R"
    length = ov["out_end"] - ov["in_start"]
    delta = length - (OUT_OFF - IN_OFF)                 # hold change (negative = shrink)
    P = ov["in_start"] - IN_OFF                          # target stack start (V13)
    off = P - X
    ncards = len(ov["cards"]); E = [e - P for e in ov.get("changes", [])]   # nest frames of each change
    assert len(E) == ncards - 1, "changes must be cards-1"
    last_change = max(E) if E else 0
    cut = max(SAFE_A, last_change + 40)
    if delta > 0: raise SystemExit(f"{oid}: needs a GROW of {delta} f: not supported yet")
    if cut - delta > SAFE_B: raise SystemExit(f"{oid}: shrink {delta} won't fit in the static hold after the card change (cut {cut})")
    print(f"== L1 {oid}: in {ov['in_start']} out {ov['out_end']} ({length} f), stack P={P}, hold {delta:+d}, cut at +{cut}, cards {ncards}, changes {ov.get('changes')}")
    if dry:
        ops, cards = card_layout(oid, E); print(f"   layout ok: {len(ops)} nest ops, text pastes {cards}"); return

    # 1-2 nest
    try:
        r19 = run("19_clone_nest.jsx", {"src": cfg["sample_nest"], "name": nest, "binPath": ["TEXT OVERLAYS", "TEXT"], "back": seq})
        print(r19); fresh = "already exists" not in r19   # 19 returns (doesn't throw) when the nest exists
    except RuntimeError as e:
        if "exists" not in str(e): raise
        fresh = False; print(f"{nest} already exists (earlier run): reusing it, card layout checked below")
    ops, cards = card_layout(oid, E)
    if fresh:
        print(run("helpers/nestops.jsx", {"seq": nest, "back": seq, "ops": ops}))
    else:
        st = run("13_inspect_nest.jsx", {"name": nest})
        want = "V6 'Graphic' f0-f2000" if ncards == 1 else f"V6 'Graphic' f{1231 + (E[-1] - 1429)}-f2000"
        if want not in st: raise SystemExit(f"{nest} exists but its card layout isn't the expected one ({want}); check it by hand")

    # 3-5 stack at scratch (make the lecture the active sequence first: nest steps leave a nest open)
    print(run("39_close_other_sequences.jsx", {"keep": seq}, 600))
    chk = run("54_clip_keys.jsx", {"seq": seq, "from": X - 10, "to": X + OUT_OFF + 300, "tracks": TRACKS})
    if "\nV" in "\n" + chk.split("\n", 1)[-1]: raise SystemExit("scratch area not empty:\n" + chk)
    print("HANDS OFF: copy sample -> scratch")
    print(run("07_select_for_copy.jsx", {"targetFrame": X, "templateFrame": S0, "firstTrack": 9, "lastTrack": 13}))
    menu("Window", "Timelines", seq); menu("Edit", "Copy"); menu("Edit", "Paste"); time.sleep(1.5)
    for tr, st, item in [(12, X, nest), (13, X, nest), (10, X + 22, ov["plate"])]:
        print(run("08_select_for_replace.jsx", {"track": tr, "startFrame": st, "itemName": item}))
        menu("Window", "Timelines", seq); menu("Clip", "Replace With Clip", "From Bin"); time.sleep(1.0)

    # 6 shrink at scratch
    a, b = X + cut, X + cut - delta
    ops = [{"op": "razor", "track": f"V{t+1}", "at": f} for t in TRACKS for f in (a, b)]
    print(run("helpers/nestops.jsx", {"seq": seq, "back": seq, "ops": ops}))
    print(run("73_remove_range.jsx", {"seq": seq, "tracks": TRACKS, "from": a, "to": b, "dryRun": False}))
    print(run("helpers/nestops.jsx", {"seq": seq, "back": seq, "ops": [{"op": "move", "track": f"V{t+1}", "start": b, "d": delta} for t in TRACKS]}))

    # 7 remove the old overlay
    print(run("73_remove_range.jsx", {"seq": seq, "tracks": [10, 11, 12, 13], "from": ov["old_from"], "to": ov["old_to"], "dryRun": False}))
    print(run("73_remove_range.jsx", {"seq": seq, "tracks": [9], "from": ov["old_from"], "to": ov["old_to"], "name": "text scaling", "dryRun": False}))

    # 8 text
    pl = [{"nest": nest, "layer": lay, "quote": 0, "part": i + 1, "show_at": at, "text": ov["cards"][ci]["text"]}
          for i, (lay, at, ci) in enumerate(cards)]
    plname = f"L1_rebuild_{oid}.json"; json.dump(pl, open(os.path.join(ROOT, "quotes", plname), "w"), indent=1, ensure_ascii=False)
    print("HANDS OFF: pasting text")
    env = dict(os.environ, LECTURE_CONFIG=cfg["lecture_config"], PASTE_LIST=plname, PASTE_TRIES="1")
    r = subprocess.run(["python3", "runner/paste_all.py"], cwd=ROOT, env=env, capture_output=True, text=True)
    print(r.stdout[-600:]);
    if "ALL CARDS DONE" not in r.stdout: raise RuntimeError("paste failed:\n" + r.stdout + r.stderr)
    # the paste loop's unhide step can re-enable layers the layout disabled (L1 F18-19, 2026-12-08: V5 card-1 copy came back on)
    offs = [o for o in card_layout(oid, E)[0] if o["op"] == "en" and not o["on"]]
    if offs: print(run("helpers/nestops.jsx", {"seq": nest, "back": seq, "ops": offs}))

    # 9-12 move into place
    end = X + cfg.get("sample_len", OUT_OFF + 120) + 10 + delta   # must reach the END of the sample's longest clip, not its last key
    print(run("75_fit_edges.jsx", {"seq": seq, "tracks": TRACKS, "from": X, "to": end, "offset": off}))
    first = run("74_select_range.jsx", {"seq": seq, "tracks": TRACKS, "from": X, "to": end, "playhead": 0})
    earliest = int(first.split("earliest ")[1].split(",")[0])
    print(run("74_select_range.jsx", {"seq": seq, "tracks": TRACKS, "from": X, "to": end, "playhead": earliest + off}))
    print("HANDS OFF: paste into place")
    menu("Window", "Timelines", seq); menu("Edit", "Copy"); menu("Edit", "Paste"); time.sleep(1.5)
    # check the placement BEFORE clearing the scratch copy: V13's first Scale key must be exactly in_start
    keys = run("54_clip_keys.jsx", {"seq": seq, "from": P - 5, "to": ov["out_end"] + 100, "tracks": [12]})
    got = [l for l in keys.splitlines() if "Motion / Scale:" in l]
    firsts = [int(l.split(":")[1].split()[0].split("=")[0]) for l in got]
    if ov["in_start"] not in firsts: raise SystemExit(f"PLACEMENT WRONG: V13 first Scale keys {firsts}, expected {ov['in_start']}. Scratch copy kept at {X}.")
    print(run("73_remove_range.jsx", {"seq": seq, "tracks": TRACKS, "from": X, "to": end, "dryRun": False}))
    if ov.get("flatten_in"):
        print(run("55_flatten_in_scale.jsx", {"seq": seq, "start": P, "tracks": [10, 11, 12, 13], "comp": "Motion", "prop": "Scale", "value": 100}))
    print(run("54_clip_keys.jsx", {"seq": seq, "from": P - 5, "to": ov["out_end"] + 100, "tracks": [12]}))
    print(f"== L1 {oid} done")

if __name__ == "__main__":
    main()
