#!/usr/bin/env python3
"""Plan a fresh overlay build from approved card text + the transcript (2026-12-07, L1).

Usage: python3 quotes/plan_fresh.py <cards.tsv> <transcript.txt> <out_prefix> [--merge 500]
cards.tsv: id <TAB> text   (book-exact screen text, one quote per row, in lecture order)
Writes <out_prefix>_plan.json and <out_prefix>_proofread.md.

- Times each card to his voice: clusters of 3-word matches between the card and the transcript; in = first matched
  word, out = end of the last matched word (estimates, about ±0.5 s; refined at build time from audio pauses).
- Line breaks: house taper (scripts/helpers/taper.py): top line widest, <= 2,300 est. px, at most 6 lines. A card that
  can't fit in 6 lines is split at punctuation (plan_text.split_text) and each part is timed on its own words.
- Grouping: consecutive cards whose gap (next in - previous out) is under --merge frames (default 500, about 21 s,
  i.e. he would be back on camera for under ~7 s between the out and the next in) share one overlay; each card change
  then goes at a pause between them (chosen at build time from the dialogue audio).
"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "quotes")); sys.path.insert(0, str(ROOT / "scripts" / "helpers"))
import plan_text as PT
from taper import taper
args = [a for a in sys.argv[1:] if not a.startswith("--")]
MERGE = int(sys.argv[sys.argv.index("--merge") + 1]) if "--merge" in sys.argv else 500
cards_tsv, tr_path, prefix = args[0], args[1], args[2]
W = lambda s: re.findall(r"[a-z0-9]+", s.lower().replace("’", "'").replace("'", ""))
def tcf(tc): h, m, s, f = map(int, tc.split(":")); return ((h * 60 + m) * 60 + s) * 24 + f
def ftc(n): n = int(n); return f"{n // 86400:02d}:{n // 1440 % 60:02d}:{n // 24 % 60:02d}:{n % 24:02d}"

# transcript words with frame estimates (start, end)
words = []; lines = Path(tr_path).read_text(encoding="utf-8").splitlines(); i = 0
while i < len(lines):
    m = re.match(r"(\d\d:\d\d:\d\d:\d\d) - (\d\d:\d\d:\d\d:\d\d)", lines[i])
    if m:
        a, b, text = tcf(m.group(1)), tcf(m.group(2)), lines[i + 2] if i + 2 < len(lines) else ""
        L = max(1, len(text))
        for t in re.finditer(r"\S+", text):
            for w in W(t.group()): words.append((w, a + (b - a) * t.start() / L, a + (b - a) * t.end() / L))
        i += 3
    else: i += 1
TW = [w for w, _, _ in words]
idx = {}
for j in range(len(TW) - 2): idx.setdefault(tuple(TW[j:j + 3]), []).append(j)

def time_text(text, after=0):
    cw = W(text); hits = []
    for k in range(len(cw) - 2):
        for j in idx.get(tuple(cw[k:k + 3]), []):
            if j >= after: hits.append(j)
    if not hits: return None
    hits.sort(); best, cur = [], [hits[0]]
    for h in hits[1:]:
        if h - cur[-1] <= 30: cur.append(h)   # allow an aside of up to ~30 words mid-quote
        else:
            if len(cur) > len(best): best = cur
            cur = [h]
    if len(cur) > len(best): best = cur
    a, b = best[0], best[-1] + 2
    return {"in": int(words[a][1]), "out": int(words[b][2]), "w0": a, "w1": b, "hits": len(best), "words": len(cw)}

import itertools
def fast_taper(text, n, cap=2300, tol=40, win=4):
    """taper() limited to breaks within `win` words of the even split points (taper() tries every combination,
    which takes minutes on 40-word cards). Same rules and cost."""
    Wd = text.split(); N = len(Wd)
    if n == 1: return [Wd and (0, [text], [PT.px(text)])] if PT.px(text) <= cap else []
    if N < n: return []
    ww = [PT.px(w + " ") for w in Wd]; cum = [0]
    for x in ww: cum.append(cum[-1] + x)
    tot = cum[-1]; cands = []
    for i in range(1, n):
        target = tot * i / n; k = min(range(1, N), key=lambda j: abs(cum[j] - target))
        cands.append(range(max(1, k - win), min(N - 1, k + win) + 1))
    out = []
    for cuts in itertools.product(*cands):
        if any(cuts[i] >= cuts[i + 1] for i in range(len(cuts) - 1)): continue
        b = (0,) + cuts + (N,); L = [" ".join(Wd[b[i]:b[i + 1]]) for i in range(n)]
        w = [cum[b[i + 1]] - cum[b[i]] for i in range(n)]
        if max(w) > cap: continue
        if any(len(l.split()) > 1 and PT.weak_end(l) for l in L[:-1]): continue
        if len(L[-1].split()) < 3: continue
        if any(w[i + 1] > w[i] + tol for i in range(n - 1)): continue
        if w[-1] > min(w[:-1]): continue
        steps = [w[i] - w[i + 1] for i in range(n - 1)]
        out.append((sum(s * s for s in steps) + (cap - w[0]) * 2, L, w))
    out.sort(key=lambda x: x[0]); return out[:1]

def split2(text):
    """Two cards at the best punctuation near the middle: sentence end first, then ; or —, then a comma."""
    mid = len(text) / 2; c = PT.split_points(text)
    near = [(r, abs(pos - mid), pos) for r, pos in c if abs(pos - mid) < len(text) * 0.3]
    pick = min(near) if near else min((abs(pos - mid), r, pos) for r, pos in c)[::-1] if c else None
    if not pick: return [text]
    pos = pick[2]; return [text[:pos].strip(), text[pos:].strip()]

def layout(text, relaxed=False):
    for tol in ((40,) if not relaxed else (40, 200, 400)):
        for n in range(1, 7):
            r = fast_taper(text, n, tol=tol)
            if r: return r[0][1]
    return None

rows = [l.rstrip("\n").split("\t") for l in open(cards_tsv, encoding="utf-8") if l.strip()]
cards, after = [], 0
for cid, text in rows:
    L = layout(text)
    parts = [text] if L else split2(text)   # no tapered 6-line layout: two cards at punctuation (house rule)
    for pi, part in enumerate(parts):
        t = time_text(part, after)
        lay = layout(part) or layout(part, relaxed=True)   # split parts: near-taper allowed
        if lay is None:   # still too long for the strict taper: fall back to the balanced breaker
            lay = PT.balanced(part).split("\n") if isinstance(PT.balanced(part), str) else PT.balanced(part)
        cards.append({"id": cid + ("" if len(parts) == 1 else "abc"[pi]), "text": part, "lines": lay, "t": t})
        if t: after = t["w0"]
# hand line breaks chosen on the proofread sheet: <prefix>_breaks.json {card id: [lines]} (must join back to the text)
_bp = Path(prefix + "_breaks.json")
if _bp.exists():
    for cid, L in json.load(open(_bp, encoding="utf-8")).items():
        for c in cards:
            if c["id"] == cid:
                assert " ".join(L).split() == c["text"].split(), f"breaks for {cid} don't match its text"
                c["lines"] = L
# overlays
ovs = []
for c in cards:
    if not c["t"]: continue
    if ovs and c["t"]["in"] - ovs[-1]["cards"][-1]["t"]["out"] < MERGE and len(ovs[-1]["cards"]) < 3: ovs[-1]["cards"].append(c)   # the sample nest has 3 card layers
    else: ovs.append({"cards": [c]})
for n, o in enumerate(ovs, 1):
    o["n"] = n; o["in"] = o["cards"][0]["t"]["in"]; o["out"] = o["cards"][-1]["t"]["out"]
json.dump({"merge": MERGE, "overlays": ovs, "untimed": [c for c in cards if not c["t"]]}, open(prefix + "_plan.json", "w"), indent=1, ensure_ascii=False)

md = [f"# Fresh overlay plan: proofread\n", f"{len(cards)} cards in {len(ovs)} overlays. Cards less than {MERGE} f (~{MERGE/24:.0f} s) apart share one overlay; the text changes at a pause between them.\n",
      "Times are his first and last word of each card (transcript estimate, about ±0.5 s).\n"]
for o in ovs:
    gap = ""
    md.append(f"\n## Overlay {o['n']:02d} — {ftc(o['in'])} to {ftc(o['out'])} ({(o['out'] - o['in']) / 24:.0f} s, {len(o['cards'])} card{'s' if len(o['cards']) > 1 else ''})\n")
    for k, c in enumerate(o["cards"]):
        t = c["t"]; flag = "" if t["hits"] >= max(2, (t["words"] - 2) * 0.5) else "  ⚠ he reads only part of this card"
        md.append(f"**Card {k + 1}** (old #{c['id']}) {ftc(t['in'])}–{ftc(t['out'])}{flag}\n")
        md.append("```\n" + "\n".join(c["lines"]) + "\n```\n")
if any(not c["t"] for c in cards):
    md.append("\n## Not found in the transcript\n")
    for c in cards:
        if not c["t"]: md.append(f"- #{c['id']}: {c['text']}\n")
Path(prefix + "_proofread.md").write_text("\n".join(md), encoding="utf-8")
print(f"{len(cards)} cards, {len(ovs)} overlays -> {prefix}_proofread.md")
for o in ovs: print(f"  {o['n']:02d} {ftc(o['in'])}-{ftc(o['out'])} cards {[c['id'] for c in o['cards']]}")
