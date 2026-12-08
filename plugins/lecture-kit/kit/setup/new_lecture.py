#!/usr/bin/env python3
"""
setup/new_lecture.py — fills in config/lecture.json for the lecture that is open in Premiere.
Run after setup/setup.sh, with the lecture sequence active in Premiere and the runner panel open.
  - asks Premiere (scripts/40_detect_project.jsx) for: sequence, fps, frame size, end of edit, sample overlay
  - lecture number from the sequence name (…_L02_… -> 2), or --lecture N
  - transcript = the .txt in transcripts/ (or --transcript), books = files in books/ (pdf/epub/txt)
  - profile = templates/hoc_short_course.json unless --profile is given
Prints what it found and anything missing.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

ap = argparse.ArgumentParser()
ap.add_argument("--lecture", type=int); ap.add_argument("--transcript"); ap.add_argument("--profile", default="templates/hoc_short_course.json")
a = ap.parse_args()

out = subprocess.run([str(ROOT / "runner" / "run_in_premiere.sh"), "scripts/40_detect_project.jsx", "60"], cwd=ROOT, capture_output=True, text=True).stdout
if "\n\nOK" not in out: sys.exit("Could not read the sequence from Premiere:\n" + out[-600:])
info = json.loads(out.strip().splitlines()[-1])

lec = a.lecture
if lec is None:
    m = re.search(r"[_\s-]L0*(\d+)[_\s-]", "_" + info["sequence"] + "_")
    lec = int(m.group(1)) if m else None
problems = []
if lec is None: problems.append("Lecture number not found in the sequence name: re-run with --lecture N")

tdir = ROOT / "transcripts"
cands = sorted(tdir.glob("*.txt")) if tdir.exists() else []
transcript = a.transcript or (str(cands[0].relative_to(ROOT)) if len(cands) == 1 else None)
if not transcript: problems.append(f"Transcript: put ONE .txt export in transcripts/ (found {len(cands)}), or pass --transcript")
bdir = next((d for d in (ROOT / "books", ROOT / "Books") if d.exists()), ROOT / "books")
books = [str(p.relative_to(ROOT)) for p in sorted(bdir.glob("*")) if p.suffix.lower() in (".pdf", ".epub", ".txt")] if bdir.exists() else []
if not books: problems.append("Books: put the source book(s) (PDF/EPUB/TXT) in books/")

layers = info["template_layers"]
roles = {}
for L in layers:
    n = (L["source"] or L["name"]).lower()
    role = "adjustment" if L["adjustment"] else "background" if "background" in n else "border" if "border" in n else "text" if "text" in n else "other"
    roles.setdefault(role, []).append(L["track"])
if not roles.get("text") or not roles.get("background"): problems.append(f"Sample overlay at the end of the edit not recognised (layers found: {roles})")

cfg = {"lecture": lec, "sequence": info["sequence"], "fps": info["fps"], "frame_size": [info["width"], info["height"]],
       "v1_end": info["v1_end"], "template_frame": info["template_frame"], "template_layers": layers, "track_roles": roles,
       "transcript": transcript, "books": books, "profile": a.profile}
(ROOT / "config").mkdir(exist_ok=True)
json.dump(cfg, open(ROOT / "config" / "lecture.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"Lecture {lec}: sequence '{info['sequence']}' ({info['fps']:.3f} fps, {info['width']}x{info['height']})")
print(f"Sample overlay at frame {info['template_frame']}: " + ", ".join(f"V{t}={r}" for r, ts in roles.items() for t in ts))
print(f"Transcript: {transcript}\nBooks: {books}\nProfile: {a.profile}\n-> config/lecture.json")
if problems: print("\nPROBLEMS:\n  " + "\n  ".join(problems)); sys.exit(1)
