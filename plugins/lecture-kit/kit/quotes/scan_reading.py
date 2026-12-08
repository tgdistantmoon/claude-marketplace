#!/usr/bin/env python3
"""Find every stretch of a transcript where he reads a book word for word (2026-12-07).
Usage: python3 quotes/scan_reading.py <transcript.txt> <book.txt> [<book2.txt> ...] [--min 8] [--gap 3]
Marks transcript words whose 4-gram (window) appears in a book, joins marked words allowing small gaps (his asides,
transcription slips), and prints spans of >= --min words with estimated frames (24 fps NDF), start/end phrases and the
book they match. Frame estimates interpolate by character position within each transcript segment (~±0.5 s)."""
import re, sys
from pathlib import Path
args = [a for a in sys.argv[1:] if not a.startswith("--")]
MIN = int(sys.argv[sys.argv.index("--min") + 1]) if "--min" in sys.argv else 8
GAP = int(sys.argv[sys.argv.index("--gap") + 1]) if "--gap" in sys.argv else 3
args = [a for a in args if not a.isdigit()]
tr, books = Path(args[0]), [Path(b) for b in args[1:]]
def tcf(tc): h, m, s, f = map(int, tc.split(":")); return ((h * 60 + m) * 60 + s) * 24 + f
def ftc(n): return f"{n // 86400:02d}:{n // 1440 % 60:02d}:{n // 24 % 60:02d}:{n % 24:02d}"
W = lambda s: re.findall(r"[a-z0-9']+", s.lower().replace("’", "'"))
lines = tr.read_text(encoding="utf-8").splitlines(); words = []   # (word, frame, raw)
i = 0
while i < len(lines):
    m = re.match(r"(\d\d:\d\d:\d\d:\d\d) - (\d\d:\d\d:\d\d:\d\d)", lines[i])
    if m:
        a, b, text = tcf(m.group(1)), tcf(m.group(2)), lines[i + 2] if i + 2 < len(lines) else ""
        toks = list(re.finditer(r"\S+", text)); L = max(1, len(text))
        for t in toks:
            for w in W(t.group()): words.append((w, a + (b - a) * t.start() / L, t.group()))
        i += 3
    else: i += 1
grams = {}
for bk in books:
    bw = W(bk.read_text(encoding="utf-8", errors="ignore"))
    for j in range(len(bw) - 3): grams.setdefault(tuple(bw[j:j + 4]), bk.stem)
mark = [None] * len(words)
for j in range(len(words) - 3):
    g = tuple(w for w, _, _ in words[j:j + 4])
    if g in grams:
        for k in range(j, j + 4): mark[k] = grams[g]
spans, cur, last = [], None, -99
for j, mk in enumerate(mark):
    if mk:
        if cur and j - last - 1 <= GAP: cur[1] = j
        else:
            if cur: spans.append(cur)
            cur = [j, j, mk]
        last = j
if cur: spans.append(cur)
n = 0
for s, e, bk in spans:
    if e - s + 1 < MIN: continue
    n += 1; fa, fb = int(words[s][1]), int(words[min(e + 1, len(words) - 1)][1])
    txt = " ".join(r for _, _, r in words[s:e + 1])
    print(f"#{n:02d} {ftc(fa)} f{fa}-f{fb} ({(fb - fa) / 24:.1f}s, {e - s + 1}w) [{bk}]\n    {txt}\n")
