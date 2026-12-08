#!/usr/bin/env python3
"""
Plan the on-screen card text for a lecture (user rules 2026-12-01):
  - no quotation marks around quotes (attribution keeps its own)
  - font size fixed; lines balanced and kept inside the MIDDLE THIRD (<= MAX_CHARS per line)
  - a card holds at most MAX_LINES lines (bottom line sits on center; more would hit the border header)
  - longer quotes are split into parts at sentence/clause breaks; each part is its own card, cross-fading when
    he starts reading that part (found in the transcript)
Writes quotes/L2_card_text.json and prints a review table.
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import build_quote_sheet as B
import lecture as LEC

ROOT = Path(__file__).resolve().parent.parent
PX_PER_CHAR = 43          # measured from the user's L2 03 card
MAX_WIDTH = 2690          # template text box width (user's L2 03 reference: widest line 2668 px)
MAX_CHARS = 2660          # ESTIMATED PIXEL width (see px()); the user's L2 18 fill matches at 2660-2720, box is ~2700 px
_NARROW = set("iljtfr.,;:'’!|"); _WIDE = set("mwMW—"); _CAPS = set("ABCDEFGHIJKLNOPQRSTUVXYZ")
def px(s):
    """estimated rendered width in pixels (3840-wide frame) of a line in the card font; calibrated on 7 measured lines (±50 px)"""
    u = 0.0
    for ch in s:
        u += 0.25 if ch == " " else 0.30 if ch in _NARROW else 0.80 if ch in _WIDE else 0.68 if ch in _CAPS else 0.9 if ch == "…" else 0.50
    return u * 103.6
MAX_LINES = 6             # CLIENT (Caleb, 2026-12-03): max 6 lines; more -> split into two cards as evenly as possible

def screen_text():
    t = {}
    for line in open(LEC.qfile("screen_text.md"), encoding="utf-8"):
        m = re.match(r"^(\d+) \| (L\d+ \d\d) \| (.+?)(?: \(pp?\. [^)]*\))?\s*$", line.strip())
        if m: t[int(m.group(1))] = m.group(3).replace("⚠", "").strip().replace("“", "").replace("”", "")   # ⚠ = unverified wording marker
    return t

NO_END = {"and", "but", "or", "nor", "yet", "which", "who", "whom", "whose", "that", "to", "of", "for", "by",
          "with", "as", "in", "not", "the", "a", "an", "since", "when", "while", "whereby", "no", "than", "their", "its",
          "his", "her", "our", "my", "your", "from", "on", "at", "into", "upon", "it", "they", "he", "she", "we", "i",
          "if", "so", "because", "though", "although", "where", "this", "these", "those", "such", "very", "more", "most",
          "less", "every", "own", "also"}   # verbs are NOT weak ends (Caleb only flagged articles/conjunctions/prepositions/pronouns)

def weak_end(line):
    """CLIENT RULE (Caleb's L1 notes, adopted for all lectures 2026-12-03): a line must not end on a weak word
    (article, conjunction, preposition, possessive, bare pronoun...) unless it ends with punctuation."""
    ws = line.split(); w = ws[-1]
    if re.search(r"[,;:.!?…—]$", w): return False
    # USER (Text L1 07, 2026-12-03): the first word of a new sentence ("…peoples. Thus") doesn't hang at a line end
    if len(ws) > 1 and re.search(r"[.!?…]['’\"]?$", ws[-2]): return True
    return w.lower().strip("…'’\"") in NO_END

FULL = 0.85   # a line counts as 'nearly full' at 85% of the box width
FULL_AT_STOP = 0.75   # ...but a line that ends a sentence may be shorter (user's L1 07: "…conquered peoples." at 77%)

ALWAYS_CARRY = {"the", "a", "an", "and", "of"}   # Caleb flagged these by name (L1 notes 031, 071, 078, 080, 102, 107, 111)

def keep(ws, carried=None):
    """how full a line must stay for the word `carried` to be carried off its end (0 = always carry)"""
    if carried and carried.lower().strip("…'’\"") in ALWAYS_CARRY: return 0
    return FULL_AT_STOP if re.search(r"[.!?…]['’\"]?$", ws[-1]) else FULL

def greedy(words, width):
    """fill each line to `width`; when a line closes on a weak word, carry that word (and any weak words before it,
    e.g. "of the") down to the next line (Caleb: Move "The" / "and" / "of the" to the next line)"""
    lines, cur = [], ""
    for w in words:
        if cur and px(cur + " " + w) > width:
            ws = cur.split(); carry = []
            # USER (Text L1 07 fix, 2026-12-03): full, even lines come first. Carry weak words down only while the
            # line stays nearly full (>= FULL of the width); otherwise leave the weak word at the end of the line.
            while len(ws) > 2 and weak_end(" ".join(ws)) and px(" ".join(ws[:-1])) >= keep(ws[:-1], ws[-1]) * width: carry.insert(0, ws.pop())
            lines.append(" ".join(ws)); cur = " ".join(carry + [w])
        else: cur = (cur + " " + w).strip()
    if cur: lines.append(cur)
    return lines

CLAUSE_STARTERS = {"was", "were", "is", "are", "and", "but", "or", "which", "who", "whom", "that", "since", "when",
                   "while", "whereby", "than", "so", "because", "if", "though", "although", "where"}

def good_break(prev_line, next_line):
    return bool(re.search(r"[,;:.!?…—]$", prev_line[-1])) or next_line[0].lower().strip("…") in CLAUSE_STARTERS

def balanced(text, width=MAX_CHARS):
    """USER STYLE (2026-12-02), reproduces both of the user's hand-made cards (L2 03 and L2 18) exactly:
    1. fill each line to the text-box width (estimated pixels, see px());
    2. if the last line has < MIN_LAST_WORDS words OR is narrower than 40% of the first line, pull words down from the
       line above until it reads as a proper line (that line may get shorter).
    4. CLIENT RULE (2026-12-03, supersedes "lines may end on 'the'"): no line ends on a weak word (see weak_end());
       greedy() carries such words down, and the short-last-line fix never pulls a weak word into a line's end."""
    words = text.split()
    lines = greedy(words, width)
    while len(lines) > 1 and (len(lines[-1].split()) < MIN_LAST_WORDS or px(lines[-1]) < 0.40 * px(lines[0])):
        prev = lines[-2].split()
        if len(prev) <= 2 or px(prev[-1] + " " + lines[-1]) > width: break
        lines[-2] = " ".join(prev[:-1]); lines[-1] = prev[-1] + " " + lines[-1]
        while len(lines[-2].split()) > 2 and weak_end(lines[-2]) and px(lines[-2].split()[-1] + " " + lines[-1]) <= width:
            pv = lines[-2].split(); lines[-2] = " ".join(pv[:-1]); lines[-1] = pv[-1] + " " + lines[-1]
    # 3. (user's L2 04) if a middle line came out short and the line ABOVE it has a comma, break the line above at
    #    its last comma instead and re-fill below: the shorter line then ends at punctuation and the next one is full.
    for k in (range(1, len(lines) - 1) if COMMA_RULE else ()):
        if px(lines[k]) >= 0.85 * width: continue
        above = lines[k - 1].split()
        cut = max((i for i, w in enumerate(above[:-1]) if w.endswith(",")), default=None)
        if cut is None or k - 1 == 0 and px(" ".join(above[:cut + 1])) < 0.8 * width: continue
        head = lines[:k - 1] + [" ".join(above[:cut + 1])]
        rest = greedy(above[cut + 1:] + " ".join(lines[k:]).split(), width)
        cand = head + rest
        while len(cand) > 1 and (len(cand[-1].split()) < MIN_LAST_WORDS or px(cand[-1]) < 0.40 * px(cand[0])):
            pv = cand[-2].split()
            if len(pv) <= 2 or px(pv[-1] + " " + cand[-1]) > width: break
            cand[-2] = " ".join(pv[:-1]); cand[-1] = pv[-1] + " " + cand[-1]
        if len(cand) == len(lines) and min(px(x) for x in cand[1:-1] or [width]) >= 0.5 * width:
            lines = cand
    # 4. final pass (client rule): no line may end on a weak word, whichever step produced it; re-flow what follows
    for _ in range(20):
        k = next((i for i in range(len(lines) - 1) if len(lines[i].split()) > 1 and weak_end(lines[i])
                  and px(" ".join(lines[i].split()[:-1])) >= keep(lines[i].split()[:-1], lines[i].split()[-1]) * width), None)
        if k is None: break
        ws = lines[k].split(); w = ws.pop()
        lines = lines[:k] + [" ".join(ws)] + greedy((w + " " + " ".join(lines[k + 1:])).split(), width)
    return lines

MIN_LAST_WORDS = 4
COMMA_RULE = False   # USER 2026-12-03 (Text L1 07): breaking a line early at a comma is NOT the style; step 3 off

def split_points(text):
    """candidate split positions (index after the break char) in order of preference: sentence, then ; or —, then ,"""
    cands = []
    for m in re.finditer(r"[.?!…] ", text): cands.append((0, m.end()))
    for m in re.finditer(r"(; | — )", text): cands.append((1, m.end()))
    for m in re.finditer(r", ", text): cands.append((2, m.end()))
    return cands

OVERRIDES = {   # quote -> phrases that start each later part (editorial choices)
    # (none at the wide L2 03 width; the 7-line rule decides)
}
UNSPOKEN = {}   # (#32's skipped sentence is now "…" in the screen text, user 2026-12-01)
MIN_GAP = 180   # frames between one card being fully in and the next card's fade-in finishing (>= 134 fade + reading time)

def split_text(text, n=None):
    if n in OVERRIDES:
        parts, rest = [], text
        for ph in OVERRIDES[n]:
            i = rest.index(ph); parts.append(rest[:i].strip()); rest = rest[i:]
        parts.append(rest.strip()); return parts
    if len(balanced(text)) <= MAX_LINES: return [text]
    n_parts = 2
    while True:
        target = len(text) / n_parts
        cands = split_points(text)
        parts, start = [], 0
        ok = True
        for k in range(1, n_parts):
            goal = target * k
            # best candidate: lowest rank, then closest to goal, after `start`
            c = [(rank, abs(pos - goal), pos) for rank, pos in cands if pos > start + 20]
            if not c: ok = False; break
            minrank = min(r for r, _, _ in c if abs(_ - goal) < target * 0.45) if any(abs(d - goal) < target * 0.45 for _, d, _ in c) else min(r for r, _, _ in c)
            pos = min((d, p) for r, d, p in c if r == minrank)[1]
            parts.append(text[start:pos].strip()); start = pos
        parts.append(text[start:].strip())
        if ok and all(len(balanced(p)) <= MAX_LINES for p in parts): return parts
        n_parts += 1
        if n_parts > 4: return parts

def main():
    T = screen_text()
    segs = B.load_segments(B.TRANSCRIPT); stream, fr = B.build_stream(segs)
    # each quote's span in the transcript stream (same search as the sheet builder)
    spans, pos = {}, 0
    for n, (sp, ep, _, _) in enumerate(B.QUOTES, 1):
        s = stream.find(B.norm(sp), pos); e = stream.find(B.norm(ep), s) + len(B.norm(ep)) - 1; pos = e
        spans[n] = (s, e)
    out, report = {}, []
    for n in sorted(T):
        parts = split_text(T[n], n)
        cards = []
        for k, p in enumerate(parts):
            entry = {"text": p, "lines": balanced(p)}
            if k > 0:
                # when does he start reading this part? find its first words in the transcript within the quote span
                words = re.findall(r"[A-Za-z']+", p)
                frame = None
                for nw in (5, 4, 3):
                    for off in range(0, 6):
                        key = B.norm(" ".join(words[off:off + nw]))
                        i = stream.find(key, spans[n][0], spans[n][1] + 1)
                        if i >= 0: frame = round(fr[i][0]); entry["found_by"] = " ".join(words[off:off + nw]); break
                    if frame: break
                if n in UNSPOKEN and UNSPOKEN[n][0] == k:
                    j = stream.find(B.norm(UNSPOKEN[n][1]), spans[n][0], spans[n][1] + 1)
                    frame = round(fr[j + len(B.norm(UNSPOKEN[n][1])) - 1][1]) + 12 + 134; entry["found_by"] = "after: " + UNSPOKEN[n][1] + " (unspoken in lecture)"
                entry["starts_at_frame"] = frame
            cards.append(entry)
        qin = round(fr[spans[n][0]][0])
        starts = [qin] + [c.get("starts_at_frame") or 0 for c in cards[1:]]
        for k in range(1, len(starts)):
            gap = starts[k] - starts[k - 1]
            if gap < MIN_GAP: report.append(f"#{n}: WARNING card {k+1} comes only {gap} f after card {k}")
        out[n] = cards
        if len(parts) > 1:
            report.append(f"#{n}: split into {len(parts)} cards")
            for k, c in enumerate(cards):
                tc = B.frames_to_tc(c["starts_at_frame"]) if c.get("starts_at_frame") else ("(quote start)" if k == 0 else "NOT FOUND")
                report.append(f"   card {k+1} [{len(c['lines'])} lines] from {tc}: " + c["text"][:90] + ("…" if len(c["text"]) > 90 else ""))
    json.dump(out, open(LEC.qfile("card_text.json"), "w"), indent=1, ensure_ascii=False)
    print("\n".join(report))
    print(f"\n{sum(len(v) for v in out.values())} cards for {len(out)} quotes; max line {max(len(l) for v in out.values() for c in v for l in c['lines'])} chars")

if __name__ == "__main__":
    main()
