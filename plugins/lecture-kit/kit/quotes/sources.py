#!/usr/bin/env python3
"""
sources.py — find where each quote comes from, and how sure we are of the on-screen wording.
No Premiere involved: works only on the transcript, Books/text/*.txt and the web.

Commands
  python3 quotes/sources.py cues
      Lists transcript moments that look like reading or citing ("he writes", "quote", "chapter", "says", names
      of works...). A reading aid for finding quotes and naming their sources; Claude still decides what is a quote.

  python3 quotes/sources.py fetch <id> <url> [--title "..."] [--edition "..."]
      Downloads a PUBLIC-DOMAIN text (Gutenberg, Online Library of Liberty, Wikisource, Avalon, Founders Online,
      archive.org...) into Books/web/<id>/ and writes Books/text/<id>.txt, then records it in
      Books/text/sources_index.json (title, edition, url, date). HTML is converted with macOS textutil.

  python3 quotes/sources.py match [--quotes quotes/L3_quote_list.json] [--only 1,5-9]
      For every quote in the quote list: takes what he actually says (start..end phrase in the transcript),
      searches EVERY Books/text/*.txt, and reports the best passage with page, scores and a rating:
        ✅ exact   — book wording matches what he reads (asides allowed): use the book's words as they are
        🔶 close   — same passage found, but worded differently: another translation/edition, or he paraphrased or
                     skipped words. Check the wording (the book passage is shown for that)
        ⚠ unverified — no matching passage in any text we have: screen text can only come from his reading
      Writes quotes/L<n>_source_matches.md (for people) and .json (for scripts).

Scores (word level): book = share of the book passage's words he says; spoken = share of his words found in the
passage (his asides lower it, so it is shown but not used for the rating); runs = share of the shared words that sit
in unbroken runs of 4+ words (high = he reads this very edition; low = another translation). See rating().
"""
import json, re, subprocess, sys, datetime
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import lecture as LEC
TEXT_DIR = ROOT / "Books" / "text"
WEB_DIR = ROOT / "Books" / "web"
INDEX = TEXT_DIR / "sources_index.json"


# ---------------------------------------------------------------- transcript
def tc_frames(tc):
    h, m, s, f = map(int, tc.split(":")); return ((h * 60 + m) * 60 + s) * LEC.TC_FPS + f

def segments(path=None):
    lines = Path(path or LEC.TRANSCRIPT).read_text(encoding="utf-8").splitlines()
    out, i = [], 0
    while i < len(lines):
        m = re.match(r"(\d\d:\d\d:\d\d:\d\d) - (\d\d:\d\d:\d\d:\d\d)", lines[i])
        if m:
            out.append((m.group(1), lines[i + 2] if i + 2 < len(lines) else "")); i += 3
        else: i += 1
    return out

def words(s):
    s = s.replace("’", "'").replace("‘", "'")
    return re.findall(r"[a-z0-9]+(?:'[a-z]+)?", s.lower())

def spoken_quote(full_words, start, end, pos):
    """his words from the start phrase to the end phrase (first occurrence after word index pos)"""
    sw, ew = words(start), words(end)
    def find(seq, frm):
        for i in range(frm, len(full_words) - len(seq) + 1):
            if full_words[i:i + len(seq)] == seq: return i
        return -1
    a = find(sw, pos)
    if a < 0: return None, pos
    b = find(ew, a)
    if b < 0: return None, pos
    return full_words[a:b + len(ew)], b + len(ew)

# ---------------------------------------------------------------- book texts
class Book:
    def __init__(self, path):
        self.path, self.name = path, path.stem
        raw = path.read_text(encoding="utf-8", errors="replace")
        raw = re.sub(r"(\w)-\n(\w)", r"\1\2", raw)                     # re-join hyphenated line breaks
        self.toks, self.page, self.spans = [], [], []                    # token, page, char span in raw
        page = None
        for m in re.finditer(r"=== PAGE (\d+) ===|[A-Za-z0-9]+(?:['’][A-Za-z]+)?", raw):
            if m.group(1): page = int(m.group(1)); continue
            self.toks.append(m.group(0).lower().replace("’", "'")); self.page.append(page); self.spans.append(m.span())
        self.raw = raw
        self.freq = Counter(self.toks)
        self.where = defaultdict(list)
        for i, t in enumerate(self.toks):
            if self.freq[t] <= 400: self.where[t].append(i)

    def excerpt(self, a, b):
        s = self.raw[self.spans[a][0]:self.spans[b][1]]
        s = re.sub(r"=== PAGE \d+ ===", " ", s)
        return re.sub(r"\s+", " ", s).strip()

def load_books():
    return [Book(p) for p in sorted(TEXT_DIR.glob("*.txt"))]

def candidates(book, sp, n=40, win=40):
    """token positions where his distinctive words cluster (works across translations: content words survive)"""
    votes = Counter()
    for w in set(sp):
        if len(w) < 4 or w not in book.where: continue
        weight = 1.0 / (1 + book.freq[w]) ** 0.5
        for i in book.where[w]:
            votes[i // win] += weight; votes[(i + win // 2) // win + 100000000] += weight   # two offset grids
    return [(b - 100000000) * win - win // 2 if b >= 100000000 else b * win for b, _ in votes.most_common(n)]

def align(book, sp, start):
    lo = max(0, start - len(sp) * 2); hi = min(len(book.toks), start + len(sp) * 3 + 60)
    win = book.toks[lo:hi]
    sm = SequenceMatcher(None, sp, win, autojunk=False)
    blocks = [b for b in sm.get_matching_blocks() if b.size >= 2]   # single shared words are noise
    if not blocks: return None
    # drop stray blocks far from the main run (a phrase repeated elsewhere on the page)
    core = max(blocks, key=lambda b: b.size)
    blocks = [b for b in blocks if abs((b.b - b.a) - (core.b - core.a)) <= len(sp)]
    # trim short runs at either end that sit much further away in the book than in his reading (stray repeats)
    while len(blocks) > 1 and blocks[0].size <= 3 and (blocks[1].b - blocks[0].b) - (blocks[1].a - blocks[0].a) > 8:
        blocks.pop(0)
    while len(blocks) > 1 and blocks[-1].size <= 3 and (blocks[-1].b - blocks[-2].b) - (blocks[-1].a - blocks[-2].a) > 8:
        blocks.pop()
    matched = sum(b.size for b in blocks)
    a = lo + blocks[0].b; z = lo + blocks[-1].b + blocks[-1].size - 1        # core passage: first..last shared run
    if z - a + 1 > len(sp) * 3: return None
    # passage shown to people: widen to cover his unmatched first/last words (other wording / translation)
    pa = max(0, a - min(blocks[0].a, 25)); pz = min(len(book.toks) - 1, z + min(len(sp) - blocks[-1].a - blocks[-1].size, 25))
    return dict(a=pa, z=pz, matched=matched, book=matched / (pz - pa + 1), spoken=matched / len(sp),
                score=sum(b.size ** 2 for b in blocks), runs=sum(b.size for b in blocks if b.size >= 4) / matched)

def best_match(books, sp):
    best = None
    for bk in books:
        for c in candidates(bk, sp):
            r = align(bk, sp, c)
            if r and (not best or r["score"] > best["score"]):
                r["bk"] = bk; best = r
    return best

def rating(m):
    """✅ same edition: most shared words sit in long unbroken runs (4+ words), i.e. he reads this very text
       (transcription slips and his asides only break runs here and there).
       🔶 same passage, other wording: shared words come in short phrases (another translation or edition).
       ⚠ no convincing passage: under a fifth of the passage is shared (location is only a guess)."""
    if not m or m["score"] < 9 or m["book"] < 0.2: return "⚠"
    if m["book"] >= 0.75 and m["runs"] >= 0.75: return "✅"
    return "🔶"

# ---------------------------------------------------------------- commands
CUE = re.compile(r"\b(he writes|she writes|writes|wrote|quote|unquote|end quote|says|said|put it|in his words|"
                 r"let me read|reads|chapter|book \w+|volume|letter|speech|address|essay|federalist|declaration|"
                 r"first(?:ly)?|second(?:ly)?|third(?:ly)?|three (?:things|reasons|causes|points|principles)|"
                 r"four (?:things|reasons|causes|points|principles))\b", re.I)

def cmd_cues(args):
    for tc, text in segments():
        hits = sorted(set(h.lower() for h in CUE.findall(text)))
        if hits: print(f"{tc}  [{', '.join(hits)}]  {text[:160]}{'…' if len(text) > 160 else ''}")

def cmd_fetch(args):
    if len(args) < 2: sys.exit("usage: sources.py fetch <id> <url> [--title ...] [--edition ...]")
    sid, url = args[0], args[1]
    opt = dict(zip(args[2::2], args[3::2]))
    d = WEB_DIR / sid; d.mkdir(parents=True, exist_ok=True)
    raw = d / "download"
    subprocess.run(["curl", "-sSL", "--fail", "-A", "Mozilla/5.0 (text-overlays source fetch)", "-o", str(raw), url], check=True)
    head = raw.read_bytes()[:2000].lower()
    out = TEXT_DIR / f"{sid}.txt"
    if b"%pdf" in head[:10]:
        pdf = d / "download.pdf"; raw.rename(pdf)
        subprocess.run([str(ROOT / "quotes" / "extract_book.sh"), str(pdf), str(out)], check=True)
    elif b"<html" in head or b"<!doctype" in head:
        html = d / "download.html"; raw.rename(html)
        subprocess.run(["textutil", "-convert", "txt", "-output", str(out), str(html)], check=True, capture_output=True)
    else:
        raw.rename(d / "download.txt"); out.write_text((d / "download.txt").read_text(encoding="utf-8", errors="replace"), encoding="utf-8")
    idx = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    idx[sid] = {"title": opt.get("--title", ""), "edition": opt.get("--edition", ""), "url": url,
                "fetched": datetime.date.today().isoformat()}
    INDEX.write_text(json.dumps(idx, indent=1, ensure_ascii=False))
    print(f"{sid}: {len(out.read_text(encoding='utf-8').split())} words -> {out}")

def parse_only(s):
    keep = set()
    for part in s.split(","):
        a, _, b = part.partition("-"); keep.update(range(int(a), int(b or a) + 1))
    return keep

def cmd_match(args):
    opt = dict(zip(args[0::2], args[1::2]))
    qpath = ROOT / opt["--quotes"] if "--quotes" in opt else LEC.qfile("quote_list.json")
    quotes = json.loads(qpath.read_text(encoding="utf-8"))
    only = parse_only(opt["--only"]) if "--only" in opt else None
    full = words(" ".join(t for _, t in segments()))
    books = load_books()
    idx = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    print(f"{len(quotes)} quotes vs {len(books)} texts: {', '.join(b.name for b in books)}\n", flush=True)
    rows, pos = [], 0
    for n, q in enumerate(quotes, 1):
        sp, pos = spoken_quote(full, q["start"], q["end"], pos)
        if only and n not in only: continue
        if not sp:
            rows.append(dict(n=n, rating="⚠", error="start/end phrase not found in transcript")); print(f"#{n:<3} ⚠ phrase not found"); continue
        m = best_match(books, sp)
        r = rating(m)
        row = dict(n=n, rating=r, spoken=" ".join(sp), note=q.get("note", ""))
        if m:
            bk = m["bk"]
            pages = sorted(set(p for p in bk.page[m["a"]:m["z"] + 1] if p))
            row.update(source=bk.name, source_title=idx.get(bk.name, {}).get("title", ""),
                       pages=pages, book_score=round(m["book"], 2), spoken_score=round(m["spoken"], 2), runs=round(m["runs"], 2),
                       passage=bk.excerpt(m["a"], m["z"]))
        rows.append(row)
        print(f"#{n:<3} {r}  {row.get('source', '-'):<34} p{','.join(map(str, row.get('pages', []))) or '-':<9} "
              f"book {row.get('book_score', 0):.2f}  spoken {row.get('spoken_score', 0):.2f}  runs {row.get('runs', 0):.2f}  {' '.join(sp[:7])}…", flush=True)
    out_json = LEC.qfile("source_matches.json"); out_md = LEC.qfile("source_matches.md")
    out_json.write_text(json.dumps(rows, indent=1, ensure_ascii=False))
    c = Counter(r["rating"] for r in rows)
    md = [f"# {LEC.PFX} quote sources", "",
          f"✅ {c['✅']} exact · 🔶 {c['🔶']} close · ⚠ {c['⚠']} unverified", "",
          "✅ he reads this text: use the book's words. 🔶 same passage, worded differently (another translation, or he "
          "paraphrased/skipped words): check the wording. "
          "⚠ not found in any text we have (the passage shown is only a guess): screen text comes from his reading.", ""]
    for r in rows:
        md += [f"## #{r['n']} {r['rating']} {r.get('source', '')} {('p. ' + ', '.join(map(str, r['pages']))) if r.get('pages') else ''}".rstrip(),
               f"- **He says:** {r.get('spoken', r.get('error', ''))}"]
        if r.get("passage"): md.append(f"- **Book ({r['book_score']:.2f} / {r['spoken_score']:.2f}):** {r['passage']}")
        md.append("")
    out_md.write_text("\n".join(md), encoding="utf-8")
    print(f"\n✅ {c['✅']}  🔶 {c['🔶']}  ⚠ {c['⚠']}  -> {out_md.relative_to(ROOT)}")

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    {"cues": cmd_cues, "fetch": cmd_fetch, "match": cmd_match}.get(cmd, lambda a: sys.exit(__doc__))(sys.argv[2:])
