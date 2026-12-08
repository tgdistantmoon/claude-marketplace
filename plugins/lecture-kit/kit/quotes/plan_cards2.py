#!/usr/bin/env python3
"""
Sequential card plan (user rules 2026-12-01, revision 2) -> quotes/L2_cards2.json + quotes/L2_paste_list2.json

Uses the template's own text layers and their built-in fade + mask animations (measured, clip time):
  V4 first card : on from the start; OFF animation 520 -> 614 (gone)            "off end" = 614
  V5 middle card: ON animation visible from ~250, fully on 303; OFF 576 -> ~620   "on start" = 250, "off end" = 620
  V9 = a copy of V5 (made in the nest when a sequence needs two middle cards)
  V6 last card  : ON animation visible from ~150, fully on 222; never goes off   "on start" = 150
  single card   : V6 slipped past its ON animation (fully on throughout)
Each change at T (the frame he starts reading the next part): previous card's off animation ENDS at T,
next card's on animation STARTS at T ("the second text fades on as soon as the first is off").
"""
import csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import plan_cards as P
import lecture as LEC

ROOT = Path(__file__).resolve().parent.parent
OFF_LEN = {"V4": 94, "V5": 44, "V9": 44}         # frames before T the off animation starts (visibly)
ON_LEN = {"V6": 72, "V5": 53, "V9": 53}          # frames after T the card is fully on

def main():
    C = json.load(open(LEC.qfile("card_text.json"), encoding="utf-8"))
    SPEC = json.load(open(LEC.qfile("specials.json"), encoding="utf-8")) if LEC.qfile("specials.json").exists() else {}
    SPLIT, LONG = SPEC.get("split_nest", {}), SPEC.get("long", {})
    qi = P.quote_ins()
    rows = list(csv.DictReader(open(LEC.qfile("quotes.csv"), encoding="utf-8")))
    nests, problems = [], []
    global SUGGEST; SUGGEST = {}

    def seq_cards(nums):
        out = []
        for n in nums:
            for k, c in enumerate(C[str(n)]):
                out.append({"quote": n, "part": k + 1, "lines": c["lines"], "T": qi[n][0] if k == 0 else c["starts_at_frame"]})
        return out

    def layers_for(n):
        if n == 1: return ["V6"]
        mids = ["V5", "V9"][: n - 2]
        if n - 2 > 2: raise SystemExit("more than 4 cards in a nest")
        return ["V4"] + mids + ["V6"]

    for r in rows:
        ov = r["overlay"]
        if ov in LONG: continue
        S, D = int(r["stack_start_frame"]), int(r["hold_change_frames"])
        gc = P.cut_for(ov, D)
        cards = seq_cards([int(x) for x in r["quote_nums"].split("+")])
        lay = layers_for(len(cards))
        seams = P.seams(S, D, gc)
        for i, c in enumerate(cards):
            c["layer"] = lay[i]
            c["on_T"] = None if i == 0 else P.to_nest(c["T"], S, D, gc)
            c["off_T"] = None if i == len(cards) - 1 else P.to_nest(cards[i + 1]["T"], S, D, gc)
            if i > 0:                                 # the change window around T must not touch a hold cut / replay
                w0, w1 = c["T"] - OFF_LEN[lay[i - 1]], c["T"] + ON_LEN[lay[i]]
                for sm in seams:
                    if w0 <= sm <= w1: problems.append(f"{ov}: change at {c['T']} ({w0}-{w1}) touches the hold cut at {sm}")
                if D > 0:
                    rep = (gc - P.TEXT_OFF, gc - P.TEXT_OFF + D); n0, n1 = P.to_nest(w0, S, D, gc), P.to_nest(w1, S, D, gc)
                    if not (n1 < rep[0] or n0 > rep[1]): problems.append(f"{ov}: change (nest {n0}-{n1}) in replayed region {rep}")
        if any(pr.startswith(ov + ":") for pr in problems):
            # search a clear cut position: shrink cut a in [310, 1165-|D|], grow cut in [310, 1146-D]
            lo, hi = (310, 1165 + D) if D < 0 else (310, 1146 - D)
            best = None
            for a in range(lo, hi + 1, 5):
                ok = True
                for i in range(1, len(cards)):
                    w0, w1 = cards[i]["T"] - OFF_LEN[lay[i - 1]] - 12, cards[i]["T"] + ON_LEN[lay[i]] + 12
                    if any(w0 <= sm <= w1 for sm in P.seams(S, D, a)): ok = False
                    if D > 0:
                        rep = (a - P.TEXT_OFF, a - P.TEXT_OFF + D); n0, n1 = P.to_nest(w0, S, D, a), P.to_nest(w1, S, D, a)
                        if not (n1 < rep[0] or n0 > rep[1]): ok = False
                if ok:
                    margin = min([abs(sm - c["T"]) for c in cards[1:] for sm in P.seams(S, D, a)] or [999])
                    if not best or margin > best[0]: best = (margin, a)
            if best and ov not in SPLIT: SUGGEST[ov] = best[1]
            elif ov not in SPLIT: problems.append(f"{ov}: NO clear cut position exists (use a split nest: add it to {LEC.PFX}_specials.json)")
        nests.append({"overlay": ov, "nest": f"Text - {ov}", "end": 1319, "cards": cards})

    # SPLIT NESTS (from <PFX>_specials.json): the text after the hold cut comes from "<nest>b". Cards that start before
    # the cut stay in the main nest; the card on screen at the cut continues into the b nest, then every later card.
    def lay_cards(cs):
        L = layers_for(len(cs)); out = []
        for i, c in enumerate(cs): out.append(dict(c, layer=L[i]))
        return out
    rowmap = {r["overlay"]: r for r in rows}
    for nd in list(nests):
        ov = nd["overlay"]
        if ov in SPLIT:
            S, D = int(rowmap[ov]["stack_start_frame"]), int(rowmap[ov]["hold_change_frames"])
            cut = SPLIT[ov]["cut"]; seam = S + cut + (D if D > 0 else 0); T0 = S + P.TEXT_OFF
            cs = nd["cards"]
            before = [c for c in cs if c["T"] < seam]; after = [c for c in cs if c["T"] >= seam]
            main = lay_cards(before)
            for i, c in enumerate(main):
                c["on_T"] = None if i == 0 else c["T"] - T0
                c["off_T"] = None if i == len(main) - 1 else main[i + 1]["T"] - T0
            nd["cards"] = main; nd["end"] = seam - T0
            bc = lay_cards([before[-1]] + after)
            for i, c in enumerate(bc):
                c["on_T"] = None if i == 0 else c["T"] - seam
                c["off_T"] = None if i == len(bc) - 1 else bc[i + 1]["T"] - seam
            nests.append({"overlay": ov, "nest": f"Text - {ov}b", "end": S + int(P.LEN_STACK) + D - seam, "cards": bc})
            problems[:] = [x for x in problems if not x.startswith(ov + ":")]

    # LONG OVERLAYS (from <PFX>_specials.json): built with pasted middle sections; each segment of the timeline shows a
    # text nest from `nest_from`. Per nest: its first segment gets the normal card sequence; a later segment of the
    # same nest at a different nest time holds one card, fully on (V5 slipped), from that nest frame.
    for ov, spec in LONG.items():
        r = rowmap[ov]; allc = seq_cards([int(x) for x in r["quote_nums"].split("+")])
        def active(t):                                   # the card on screen at timeline frame t
            cur = allc[0]
            for c in allc:
                if c["T"] <= t: cur = c
            return cur
        order = []
        for sg in spec["segments"]:
            if sg["nest"] not in order: order.append(sg["nest"])
        for nest in order:
            segs = [g for g in spec["segments"] if g["nest"] == nest]
            first = segs[0]; f0, f1, nf = first["from"], first["to"], first["nest_from"]
            start = active(f0)
            seqc = [start] + [c for c in allc if f0 < c["T"] < f1 and c is not start]
            laid = lay_cards(seqc)
            for i, c in enumerate(laid):
                c["on_T"] = None if i == 0 else c["T"] - f0 + nf
                c["off_T"] = None if i == len(laid) - 1 else laid[i + 1]["T"] - f0 + nf
                c["static"] = False
            nd = {"overlay": ov, "nest": nest, "end": max(g["nest_from"] + g["to"] - g["from"] for g in segs), "cards": laid}
            for g in segs[1:]:
                if g["nest_from"] == nf: continue                       # same nest region shown again (a pasted copy)
                c = active(g["from"]); nd["cards"].append(dict(c, layer="V5", on_T=None, off_T=None, static=True))
                nd["v6_end"] = g["nest_from"]; nd["v5_from"] = g["nest_from"]
            if nest == f"Text - {ov}": nd["end"] = max(nd["end"], 1319)
            nests.append(nd)

    # reading time (user, 2026-12-02): the LAST card of an overlay must be fully readable >= MIN_READ frames before the
    # out transition; if not, suggest extra hold for quotes/L2_hold_extra.json (the sheet builder adds it)
    MIN_READ = 64
    for r in rows:
        ov = r["overlay"]; nd = next((x for x in nests if x["overlay"] == ov and x["nest"] == f"Text - {ov}"), None)
        if not nd or len(nd["cards"]) < 2 or ov in LONG: continue
        S, D = int(r["stack_start_frame"]), int(r["hold_change_frames"])
        last = nd["cards"][-1]; full_on = last["T"] + ON_LEN.get(last["layer"], 72); out_start = S + 1169 + D
        if out_start - full_on < MIN_READ:
            problems.append(f"{ov}: last card readable only {(out_start - full_on) / LEC.FPS:.1f}s -> add {MIN_READ - (out_start - full_on)} f to quotes/{LEC.PFX}_hold_extra.json")

    # paste list: a frame where each card is fully on (other cards are hidden during the paste anyway)
    paste = []
    for nd in nests:
        for c in nd["cards"]:
            L = c["layer"]
            if c.get("static"): show = 1200
            elif c["on_T"] is None and c["off_T"] is None: show = min(600, nd["end"] // 2)
            elif c["on_T"] is None: show = max(5, c["off_T"] - 200)
            elif L == "V6": show = min(nd.get("v6_end", nd["end"]) - 5, c["on_T"] + 100)
            else: show = c["on_T"] + 120               # V5/V9 before it is razored for its off timing
            paste.append({"nest": nd["nest"], "layer": L, "quote": c["quote"], "part": c["part"], "show_at": show,
                          "text": "\n".join(c["lines"])})
    json.dump({"nests": nests, "problems": problems}, open(LEC.qfile("cards2.json"), "w"), indent=1, ensure_ascii=False)
    json.dump(paste, open(LEC.qfile("paste_list2.json"), "w"), indent=1, ensure_ascii=False)
    for nd in nests:
        if len(nd["cards"]) > 1:
            print(nd["nest"].ljust(16), " -> ".join(f'{c["layer"]}:q{c["quote"]}.{c["part"]}' + (f'@{c["on_T"]}' if c["on_T"] is not None else "") for c in nd["cards"]))
    print(f"\n{len(nests)} nests, {len(paste)} cards")
    print("PROBLEMS:\n  " + "\n  ".join(problems) if problems else "No problems.")
    if SUGGEST: print("SUGGESTED CUTS (stack-relative):", json.dumps(SUGGEST))

if __name__ == "__main__":
    main()
