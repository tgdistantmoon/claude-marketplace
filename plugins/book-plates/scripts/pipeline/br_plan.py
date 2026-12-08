#!/usr/bin/env python3
"""B-Roll master setup planner (see book-plates/CLAUDE.md "Begin B-Roll Master Setup"). Run in $BP_S. Needs br_dump.json.

  br_plan.py fr-classify            -> fr.js: 3 JPEGs per V1 clip (25/50/75%) into cls/NNN_pP.jpg
  br_plan.py samples                -> brightness of the 3 samples per clip; flags lightpan candidates (max/min > 1.5)
  br_plan.py fr-lp 3,7,12 [step]    -> fr.js: a JPEG every `step` s (default 0.5) through those V1 clips into lp/NNN/<sec>.jpg
  br_plan.py lum                    -> br_lum.json: per lightpan clip, the brightest pass (page-centre luminance >= 50% of peak, around the peak) + peak time
  br_plan.py plan                   -> br_plan.json (nests, sections, plates, psds) + br_plan.md (checkpoint table). Needs br_class.json, env BP_VFX
  br_plan.py fr-plates              -> fr.js: TIFF plates from br_plan.json
  br_plan.py psd                    -> sips TIFF -> PSD for blank pages / lightpans (never overwrites)

br_class.json: {"<V1 index>": {"cls": CLASS, "title": "Miracles", "nest": true, "note": "..."}}
  CLASS: cover_named | title_page | cover_blank | page_h | page_v | lp_h | lp_v | text_unsure | unsure
  nest:false = no nest/plate (lighting variant of the next shot; unsure). Optional "plate": seconds, "trim": [s0, s1] (sequence seconds).
"""
import json, os, re, subprocess, sys, glob

TPS = 254016000000
D = json.load(open("br_dump.json"))
TB = int(D["timebase"])
V1 = D["v1"]

SECTIONS = ["Named Book Covers", "Named Cover Pages", "Blank Book Covers", "Horizontal Blank Pages", "Vertical Blank Pages",
            "Horizontal Blank Pages - Lightpan", "Vertical Blank Pages - Lightpan", "Not Sure"]
# class -> (section, nest bin, plate subfolder, psd subfolder or None, naming kind)
CLS = {
    "cover_named": ("Named Book Covers", "Nests/Named Book Covers", "Named Pages", None, "named_cover"),
    "title_page": ("Named Cover Pages", "Nests/Named Title Pages", "Named Pages", None, "named_title"),
    "cover_blank": ("Blank Book Covers", "Nests/BC Blank Covers", "Book Covers", None, "cover"),
    "page_h": ("Horizontal Blank Pages", "Nests/BC Blank Pages", "B-Roll", "B-Roll", "bc"),
    "page_v": ("Vertical Blank Pages", "Nests/BC Blank Pages", "B-Roll", "B-Roll", "bc"),
    "lp_h": ("Horizontal Blank Pages - Lightpan", "Nests/BC Lightpans", "Lightpan", "Lightpan", "lp"),
    "lp_v": ("Vertical Blank Pages - Lightpan", "Nests/BC Lightpans", "Lightpan", "Lightpan", "lp"),
    "text_unsure": ("Not Sure", "Nests/BC Blank Pages", "B-Roll", None, "bc"),
    "unsure": ("Not Sure", None, None, None, None),
}

def frame(sec):  # sequence seconds -> ticks on a frame boundary
    return int(round(sec * TPS / TB)) * TB

def js_fr(rows):
    open("fr.js", "w").write("$.global.__FR=" + json.dumps(rows) + ";")
    print("fr.js: %d frames" % len(rows))

def lum_of(path, centre=False):
    """Mean luminance; centre=True measures only the middle half of the frame (the page), which is what picks the right lightpan pass."""
    from PIL import Image, ImageStat
    im = Image.open(path).convert("L"); im.thumbnail((256, 256))
    if centre: w, h = im.size; im = im.crop((w // 4, h // 4, 3 * w // 4, 3 * h // 4))
    return ImageStat.Stat(im).mean[0]

cmd = sys.argv[1]
S = os.environ.get("BP_S", os.getcwd()).rstrip("/")

if cmd == "fr-classify":
    rows = []
    for c in V1:
        for p in (25, 50, 75):
            rows.append([c["s0"] + (c["s1"] - c["s0"]) * p / 100.0, "%s/cls/%03d_p%d" % (S, c["i"], p), "jpeg"])
    js_fr(rows)

elif cmd == "samples":
    for c in V1:
        v = [lum_of("cls/%03d_p%d.jpg" % (c["i"], p)) for p in (25, 50, 75) if os.path.exists("cls/%03d_p%d.jpg" % (c["i"], p))]
        flag = "  <- LIGHTPAN?" if v and min(v) > 0 and max(v) / min(v) > 1.5 else ""
        print("%03d %-28s %6.1f-%6.1fs  %s%s" % (c["i"], c["name"][:28], c["s0"], c["s1"], " ".join("%5.1f" % x for x in v), flag))

elif cmd == "fr-lp":
    idx = [int(x) for x in sys.argv[2].split(",")]; step = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
    rows = []
    for c in V1:
        if c["i"] not in idx: continue
        t = c["s0"] + step / 2
        while t < c["s1"]:
            rows.append([t, "%s/lp/%03d/%09.3f" % (S, c["i"], t), "jpeg"]); t += step
    js_fr(rows)

elif cmd == "lum":
    out = {}
    for d in sorted(glob.glob("lp/[0-9][0-9][0-9]")):
        fs = sorted(glob.glob(d + "/*.jpg")); ts = [float(os.path.basename(f)[:-4]) for f in fs]; v = [lum_of(f, True) for f in fs]
        if not v: continue
        k = max(range(len(v)), key=lambda i: v[i]); thr = 0.5 * v[k]; a = b = k
        while a > 0 and v[a - 1] >= thr: a -= 1
        while b < len(v) - 1 and v[b + 1] >= thr: b += 1
        step = ts[1] - ts[0] if len(ts) > 1 else 0.5
        out[str(int(os.path.basename(d)))] = {"peak": ts[k], "trim": [ts[a] - step / 2, ts[b] + step / 2], "peakLum": v[k],
                                             "passes": sum(1 for i in range(1, len(v)) if v[i] >= thr > v[i - 1]) + (v[0] >= thr)}
        print(os.path.basename(d), out[str(int(os.path.basename(d)))])
    json.dump(out, open("br_lum.json", "w"), indent=1)

elif cmd == "plan":
    VFX = os.environ.get("BP_VFX") or sys.exit("set BP_VFX (the course VFX root)")
    K = json.load(open("br_class.json")); L = json.load(open("br_lum.json")) if os.path.exists("br_lum.json") else {}
    have = set(D["seqNames"])
    def top(pat):
        n = [int(m.group(1)) for s in have for m in [re.match(pat, s)] if m]; return max(n) if n else 0
    nbc, ncov, nlp = top(r"^BC_(\d+)$"), top(r"^Book Cover_(\d+)$"), top(r"^LP_(\d+)$")
    used = set(have); nests = []; sec = {s: [] for s in SECTIONS}; plates = []; psds = []; table = []
    missing = [c["i"] for c in V1 if str(c["i"]) not in K]
    if missing: sys.exit("br_class.json has no entry for V1 index %s" % missing)
    for c in V1:
        k = K[str(c["i"])]; cl = k["cls"]; section, binp, pdir, sdir, kind = CLS[cl]
        sec[section].append(c["start"]); name = ""
        if k.get("nest", cl != "unsure") and kind:
            if kind == "bc": nbc += 1; name = "BC_%02d" % nbc
            elif kind == "cover": ncov += 1; name = "Book Cover_%d" % ncov
            elif kind == "lp": nlp += 1; name = "LP_%02d" % nlp
            else:
                base = "%s %s" % (k["title"], "Book Cover" if kind == "named_cover" else "Title Page"); name = base; r = 2
                while name in used: name = "%s %02d" % (base, r); r += 1
            used.add(name)
            trim = k.get("trim") or (L.get(str(c["i"]), {}).get("trim") if kind == "lp" else None)
            a, b = (frame(max(trim[0], c["s0"])), frame(min(trim[1], c["s1"]))) if trim else (None, None)
            nests.append([c["start"], name, binp, a, b])
            mid = k.get("plate") or (L.get(str(c["i"]), {}).get("peak") if kind == "lp" else None)
            if mid is None: mid = ((a if a is not None else c["start"]) + (b if b is not None else c["end"])) / 2.0 / TPS
            tif = "%s/BC_Plates/%s/%s" % (VFX, pdir, name); plates.append([mid, tif, "tiff"])
            if sdir: psds.append([tif + ".tif", "%s/BC_Psd/%s/%s.psd" % (VFX, sdir, name)])
        table.append("| %03d | %s | %.1f-%.1f | %s | %s | %s |" % (c["i"], c["name"], c["s0"], c["s1"], cl, name or "(no nest)", k.get("note", "")))
    plan = {"nests": nests, "sections": [[s, sec[s]] for s in SECTIONS if sec[s]], "plates": plates, "psds": psds}
    json.dump(plan, open("br_plan.json", "w"), indent=1)
    md = ["| # | clip | time | class | nest | note |", "|---|---|---|---|---|---|"] + table
    md += ["", "Sections: " + "; ".join("%s (%d)" % (s, len(sec[s])) for s in SECTIONS if sec[s]),
           "Nests: %d, plates: %d, PSDs: %d" % (len(nests), len(plates), len(psds))]
    open("br_plan.md", "w").write("\n".join(md) + "\n"); print("\n".join(md))

elif cmd == "fr-plates":
    js_fr(json.load(open("br_plan.json"))["plates"])

elif cmd == "psd":
    for tif, psd in json.load(open("br_plan.json"))["psds"]:
        if os.path.exists(psd): print("EXISTS (kept)", psd); continue
        if not os.path.exists(tif): print("MISSING TIFF", tif); continue
        os.makedirs(os.path.dirname(psd), exist_ok=True)
        r = subprocess.run(["sips", "-s", "format", "psd", tif, "--out", psd], capture_output=True, text=True)
        print(("OK " if os.path.exists(psd) and os.path.getsize(psd) > 0 else "FAILED ") + psd + ("" if r.returncode == 0 else " " + r.stderr.strip()))
else:
    sys.exit(__doc__)
