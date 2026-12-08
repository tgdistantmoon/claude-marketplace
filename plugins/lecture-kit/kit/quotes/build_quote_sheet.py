#!/usr/bin/env python3
"""
Build the quote sheet for a lecture from a Premiere transcript export.

- Transcript: segments "HH:MM:SS:FF - HH:MM:SS:FF" + speaker + text (23.976 NDF timecode = 24 frame counts/sec).
- Each quote is defined by a start phrase and end phrase (as transcribed).
- Times inside a segment are interpolated by character position (estimate, ~±0.5 s).
- Overlay placement follows the template stack (see PROCESSES.md):
    text sharp at stack frame SHARP, first out keyframe at OUT, stack length LEN.
    stack_start = quote_in - SHARP ; hold change = (quote_out - quote_in) - (OUT - SHARP)

Usage: python3 quotes/build_quote_sheet.py   -> writes quotes/L<n>_quotes.csv and prints a report
"""
import csv, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import lecture as LEC                       # per-lecture settings: config/lecture.json + template profile
TRANSCRIPT = LEC.TRANSCRIPT
OUT_CSV = LEC.qfile("quotes.csv")
LECTURE = LEC.LECTURE
FPS_TC = LEC.TC_FPS    # timecode frame count (23.976 NDF -> 24)
_S = LEC.PROFILE.get("stack", {})
SHARP, OUT, LEN = _S.get("text_sharp", 235), _S.get("first_out_key", 1169), _S.get("length", 1378)   # template anchors (stack-relative)
MIN_HOLD_CUT = _S.get("shrink_cut_max", 1165) - _S.get("quiet_from", 310)   # max frames 11_retime_hold.jsx can remove

# (start phrase, end phrase, confidence, note) — phrases exactly as transcribed
# (start phrase, end phrase, confidence, note) — phrases exactly as transcribed. Written per lecture by Claude
# into quotes/L<n>_quote_list.json after reading the transcript (see PROCESSES.md "Find quotes").
_ql = LEC.qfile("quote_list.json")
QUOTES = [(q["start"], q["end"], q["confidence"], q["note"]) for q in json.load(open(_ql, encoding="utf-8"))] if _ql.exists() else []

def tc_to_frames(tc):
    h, m, s, f = map(int, tc.split(":"))
    return ((h * 60 + m) * 60 + s) * FPS_TC + f

def frames_to_tc(n):
    f = n % FPS_TC; s = n // FPS_TC
    return f"{s // 3600:02d}:{s // 60 % 60:02d}:{s % 60:02d}:{f:02d}"

def load_segments(path):
    segs, lines = [], path.read_text(encoding="utf-8").splitlines()
    i = 0
    while i < len(lines):
        m = re.match(r"(\d\d:\d\d:\d\d:\d\d) - (\d\d:\d\d:\d\d:\d\d)", lines[i])
        if m:
            text = lines[i + 2] if i + 2 < len(lines) else ""
            segs.append((tc_to_frames(m.group(1)), tc_to_frames(m.group(2)), text))
            i += 3
        else:
            i += 1
    return segs

def norm(s): return re.sub(r"[^a-z0-9]", "", s.lower())

def build_stream(segs):
    """Normalized character stream with a frame estimate per character."""
    chars, frames = [], []
    for a, b, text in segs:
        n = norm(text); L = max(len(n), 1)
        for k, ch in enumerate(n):
            chars.append(ch); frames.append((a + (b - a) * k / L, a + (b - a) * (k + 1) / L))
    return "".join(chars), frames

def main():
    segs = load_segments(TRANSCRIPT)
    stream, fr = build_stream(segs)
    quotes, pos = [], 0
    for n, (sp, ep, conf, note) in enumerate(QUOTES, 1):
        s_i = stream.find(norm(sp), pos)
        if s_i < 0: sys.exit(f"Quote {n}: start phrase not found: {sp!r}")
        e_i = stream.find(norm(ep), s_i)
        if e_i < 0: sys.exit(f"Quote {n}: end phrase not found: {ep!r}")
        e_i += len(norm(ep)) - 1
        pos = e_i
        quotes.append(dict(n=n, q_in=round(fr[s_i][0]), q_out=round(fr[e_i][1]), conf=conf, sp=sp, ep=ep, note=note))

    # Merge quotes whose overlays would overlap: one overlay holds from the first quote's in to the last quote's out
    groups = []
    for q in quotes:
        if groups:
            g = groups[-1]
            g_end = g["q_in"] - SHARP + LEN + (g["q_out"] - g["q_in"]) - (OUT - SHARP)
            if q["q_in"] - SHARP < g_end:
                g["q_out"] = max(g["q_out"], q["q_out"]); g["members"].append(q); continue
        groups.append(dict(q_in=q["q_in"], q_out=q["q_out"], members=[q]))

    # extra hold (frames) so a late last card stays readable >= ~2.7 s (user rule 2026-12-02); see quotes/L2_hold_extra.json
    extra_path = LEC.qfile("hold_extra.json")
    EXTRA = json.load(open(extra_path)) if extra_path.exists() else {}
    rows = []
    for k, g in enumerate(groups, 1):
        dur = g["q_out"] - g["q_in"] + EXTRA.get(f"L{LECTURE} {k:02d}", 0)
        stack_start = g["q_in"] - SHARP
        hold_delta = dur - (OUT - SHARP)
        stack_end = stack_start + LEN + hold_delta
        m = g["members"]
        flags = [x["note"] for x in m if x["note"]]
        if len(m) > 1: flags.insert(0, "MERGED quotes " + ", ".join(f'#{x["n"]}' for x in m) + " (holds through his commentary between them)")
        if hold_delta < -MIN_HOLD_CUT: flags.append(f"TOO SHORT for template hold (min {(OUT - SHARP) - MIN_HOLD_CUT} f): out transition will start late")
        rows.append({
            "overlay": f"L{LECTURE} {k:02d}",
            "quote_nums": "+".join(str(x["n"]) for x in m),
            "quote_in_tc": frames_to_tc(g["q_in"]), "quote_out_tc": frames_to_tc(g["q_out"]),
            "quote_in_frame": g["q_in"], "quote_out_frame": g["q_out"],
            "duration_s": round(dur / LEC.FPS, 1),
            "stack_start_frame": stack_start, "stack_end_frame": stack_end,
            "hold_change_frames": max(hold_delta, -MIN_HOLD_CUT),
            "confidence": min((x["conf"] for x in m), key=["low", "medium", "high"].index),
            "start_words": m[0]["sp"], "end_words": m[-1]["ep"],
            "notes": "; ".join(flags),
            "approved": "",
        })
    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    for r in rows:
        print(f'{r["overlay"]}  q{r["quote_nums"]:<9} {r["quote_in_tc"]} -> {r["quote_out_tc"]}  {r["duration_s"]:>5}s  stack {r["stack_start_frame"]:>6}  hold {r["hold_change_frames"]:>5}  {r["confidence"]:<6} {r["notes"][:70]}')
    print(f"\n{len(quotes)} quotes -> {len(rows)} overlays -> {OUT_CSV}")

if __name__ == "__main__":
    main()
