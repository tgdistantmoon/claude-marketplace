"""
Per-lecture settings, shared by every planner/runner script.
Reads config/lecture.json (written by setup/new_lecture.py) and the template profile it points to.
  LECTURE       lecture number (int)           PFX  "L<n>" used in overlay/nest names and file names ("L2_quotes.csv")
  SEQ           lecture sequence name          FPS  frame rate (timecode counts at round(FPS))
  TEMPLATE_FRAME start frame of the sample overlay at the end of the edit
  TRANSCRIPT    Path to the transcript txt     BOOKS list of book files
  PROFILE       dict: the template profile (templates/<name>.json) — fonts, layout, card/mask timings, zoom...
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
import os
_cfg_path = ROOT / os.environ.get("LECTURE_CONFIG", "config/lecture.json")   # e.g. LECTURE_CONFIG=config/lecture_L2.json
CFG = json.load(open(_cfg_path, encoding="utf-8")) if _cfg_path.exists() else {}

LECTURE = int(CFG.get("lecture", 2))
PFX = f"L{LECTURE}"
SEQ = CFG.get("sequence", "")
FPS = float(CFG.get("fps", 23.976023976))
TC_FPS = round(FPS)
TEMPLATE_FRAME = int(CFG.get("template_frame", 55370))
TRANSCRIPT = ROOT / CFG.get("transcript", "transcripts/MISSING.txt")
BOOKS = [ROOT / b for b in CFG.get("books", [])]
HAND_STYLED = set(CFG.get("hand_styled", []))   # text nests the editor styled by hand: never re-paste without asking
_prof_path = ROOT / CFG.get("profile", "templates/hoc_short_course.json")
PROFILE = json.load(open(_prof_path, encoding="utf-8")) if _prof_path.exists() else {}

def qfile(name):
    """quotes/<PFX>_<name>, e.g. qfile('quotes.csv') -> quotes/L2_quotes.csv"""
    return ROOT / "quotes" / f"{PFX}_{name}"
