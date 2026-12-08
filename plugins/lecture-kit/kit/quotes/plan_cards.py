#!/usr/bin/env python3
"""
Plan the quote cards inside every overlay's text nest(s) -> quotes/L2_cards.json

For each overlay: which text nest(s), which card layer (V4 = card A, V6 = card B, V5 = card C),
the nest-time range each card must cover, and the cross-fade timing (template shape, linear):
  outgoing card: Opacity 100->0 over [E-131, E-37]   (template: 520-614, card B fully in at 651)
  incoming card: Opacity 0->100 over [E-134, E], Blur Amount 5->0 over [E-104, E]
  where E = nest frame at which the next quote starts (card fully in when he starts reading it).
Timeline -> nest mapping accounts for the hold cut made by 11_retime_hold.jsx:
  shrink (D<0): cut at S+310, |D| removed;  grow (0<D<=446): cut at S+700, left extended by D.
L2 21 (long overlay) uses its own nests b/c/d (see PROCESSES.md).
"""
import csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import build_quote_sheet as B

ROOT = Path(__file__).resolve().parent.parent
TEXT_OFF = 59                                    # text clip starts at stack + 59, in point 0 (profile stack.text_offset)
FADE_IN, FADE_OUT_A, FADE_OUT_B, BLUR_IN = 134, 131, 37, 104

def quote_ins():
    segs = B.load_segments(B.TRANSCRIPT); stream, fr = B.build_stream(segs); pos, out = 0, {}
    for n, (sp, ep, _, _) in enumerate(B.QUOTES, 1):
        s = stream.find(B.norm(sp), pos); e = stream.find(B.norm(ep), s) + len(B.norm(ep)) - 1; pos = e
        out[n] = (round(fr[s][0]), round(fr[e][1]))
    return out

# per-overlay hold-cut positions (stack-relative), chosen clear of text changes; defaults: shrink 310, grow 700
import lecture as LEC
CUTS = json.load(open(LEC.qfile("cuts.json"))) if LEC.qfile("cuts.json").exists() else {}
LEN_STACK = LEC.PROFILE.get("stack", {}).get("length", 1378)
GROW_CUT = CUTS                       # back-compat name

def cut_for(ov, D):
    return CUTS.get(ov, 310 if D < 0 else 700)

def to_nest(t, S, D, gc=None):
    T0 = S + TEXT_OFF
    if D < 0:
        a = gc if gc is not None else 310
        return t - T0 + (-D if t >= S + a else 0)
    if D > 0:
        c = S + (gc if gc is not None else 700)
        return t - T0 - (D if t >= c + D else 0)
    return t - T0

def seams(S, D, gc=None):
    if D < 0: return [S + (gc if gc is not None else 310)]
    if D > 0: return [S + (gc if gc is not None else 700) + D]
    return []

def main():
    qi = quote_ins()
    rows = list(csv.DictReader(open(LEC.qfile("quotes.csv"), encoding="utf-8")))
    plan, problems = [], []
    for r in rows:
        ov = r["overlay"]; n2 = ov.split()[1]; S = int(r["stack_start_frame"]); D = int(r["hold_change_frames"])
        nums = [int(x) for x in r["quote_nums"].split("+")]
        nest = f"Text - {ov}"
        if ov == "L2 21":
            continue
        end_nest = 1319                          # text clip covers nest 0..1319 in every built overlay
        if len(nums) == 1:
            plan.append({"overlay": ov, "nest": nest, "cards": [
                {"layer": "V6", "quote": nums[0], "from": 0, "to": end_nest, "fade_out_end": None, "fade_in_end": None,
                 "show_at": 600}]})
            continue
        if len(nums) != 2:
            problems.append(f"{ov}: {len(nums)} quotes in a normal overlay, not handled"); continue
        t2 = qi[nums[1]][0]
        gc = cut_for(ov, D)
        E = to_nest(t2, S, D, gc)
        win = (t2 - FADE_IN, t2)
        for sm in seams(S, D, gc):
            if win[0] < sm <= win[1]:
                problems.append(f"{ov}: cross-fade window {win} straddles the hold cut at {sm}")
        if D > 0:                                 # replayed nest region in a grow
            rep = (gc - TEXT_OFF, gc - TEXT_OFF + D)
            if not (E < rep[0] or E - FADE_IN > rep[1]):
                problems.append(f"{ov}: cross-fade (nest {E - FADE_IN}-{E}) falls in the replayed nest region {rep}")
        plan.append({"overlay": ov, "nest": nest, "cards": [
            {"layer": "V4", "quote": nums[0], "from": 0, "to": E, "fade_out_end": E, "fade_in_end": None, "show_at": max(5, E - 300)},
            {"layer": "V6", "quote": nums[1], "from": E - FADE_IN, "to": end_nest, "fade_out_end": None, "fade_in_end": E,
             "show_at": min(end_nest - 5, E + 60)}]})

    # L2 21: four quotes across nests (map from PROCESSES.md)
    S21 = 32153; T0 = S21 + TEXT_OFF
    e24 = qi[24][0] - T0                                   # main nest, card 23 -> 24
    e25 = qi[25][0] - 33293                                # nest b starts at timeline 33293
    e26 = qi[26][0] - 34793                                # nest d starts at timeline 34793
    plan.append({"overlay": "L2 21", "nest": "Text - L2 21", "cards": [
        {"layer": "V4", "quote": 23, "from": 0, "to": e24, "fade_out_end": e24, "fade_in_end": None, "show_at": max(5, e24 - 300)},
        {"layer": "V6", "quote": 24, "from": e24 - FADE_IN, "to": 1081, "fade_out_end": None, "fade_in_end": e24, "show_at": e24 + 60},
        {"layer": "V5", "quote": 26, "from": 1081, "to": 1319, "fade_out_end": None, "fade_in_end": None, "show_at": 1200}]})
    plan.append({"overlay": "L2 21", "nest": "Text - L2 21b", "cards": [
        {"layer": "V4", "quote": 24, "from": 0, "to": e25, "fade_out_end": e25, "fade_in_end": None, "show_at": 10},
        {"layer": "V6", "quote": 25, "from": e25 - FADE_IN, "to": 500, "fade_out_end": None, "fade_in_end": e25, "show_at": e25 + 60}]})
    plan.append({"overlay": "L2 21", "nest": "Text - L2 21c", "cards": [
        {"layer": "V6", "quote": 25, "from": 0, "to": 500, "fade_out_end": None, "fade_in_end": None, "show_at": 250}]})
    plan.append({"overlay": "L2 21", "nest": "Text - L2 21d", "cards": [
        {"layer": "V4", "quote": 25, "from": 0, "to": e26, "fade_out_end": e26, "fade_in_end": None, "show_at": 5},
        {"layer": "V6", "quote": 26, "from": e26 - FADE_IN, "to": 317, "fade_out_end": None, "fade_in_end": e26, "show_at": min(312, e26 + 60)}]})
    for p in plan:
        for c in p["cards"]:
            if c["fade_in_end"] is not None and c["from"] < 0: problems.append(f'{p["nest"]}: fade starts before nest 0 ({c["from"]})')

    out = LEC.qfile("cards.json")
    json.dump({"plan": plan, "problems": problems}, open(out, "w"), indent=1)
    for p in plan:
        print(p["nest"].ljust(18), " | ".join(f'{c["layer"]} q{c["quote"]} {c["from"]}-{c["to"]}' + (f' (fade done {c["fade_in_end"] or c["fade_out_end"]})' if (c["fade_in_end"] or c["fade_out_end"]) else "") for c in p["cards"]))
    print("\nPROBLEMS:" if problems else "\nNo problems.", *problems, sep="\n  ")

if __name__ == "__main__":
    main()
