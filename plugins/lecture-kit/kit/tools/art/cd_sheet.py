"""Copyright-directory sheet rows for one lecture: every archival still with its timecodes.
Usage: python3 tools/art/cd_sheet.py <stills.txt from 105> <resolved.json> <out.csv> [extra.json]
See PROCESSES.md "Copyright directory sheet (image credits with timecodes)"."""
import csv, json, re, sys

FPS, TB = 23.976023976024, 24          # NDF timecode on a 23.976 sequence (zeroPoint 0)
GAP = 1.0                              # seconds: appearances closer than this merge into one row

stills, resolved, out = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
extra = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else {}
resolved.update(extra)

def tc(sec):
    f = round(sec * FPS); return "%02d:%02d:%02d:%02d" % (f // (TB * 3600), f // (TB * 60) % 60, f // TB % 60, f % TB)

def tidy(s):
    s = re.sub(r"\s*(title|label|date) QS:.*$", "", s or "", flags=re.S)
    s = re.sub(r"^(English|French|Italian|Spanish|German|Dutch):\s+", "", s).strip()
    return re.sub(r"\s+", " ", s)

rows = []
for line in open(stills):
    p = line.rstrip("\n").split("\t")
    if len(p) < 6 or "/06_Archival/" not in p[5] or "HOC_MON01" not in p[5] or p[4] == "DIS": continue
    rows.append((float(p[0]), float(p[1]), p[3], p[5].split("06_Archival/")[1]))

# merge contiguous appearances of the same file
rows.sort(key=lambda r: (r[3], r[0])); merged = []
for a, b, via, f in rows:
    if merged and merged[-1][3] == f and a - merged[-1][1] <= GAP:
        merged[-1][1] = max(merged[-1][1], b)
    else:
        merged.append([a, b, via, f])
merged.sort(key=lambda r: r[0])

hdr = ["Initial", "Timecode", "Description", "Asset", "Link", "Source", "Copyright", "Attribution", "Price",
       "Copyright Status Check:", "CD check Inital:", "Date checked:"]
with open(out, "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(hdr)
    for a, b, via, f in merged:
        r = resolved.get(f) or {}
        title, artist = tidy(r.get("title", "")), tidy(r.get("artist", ""))
        date = re.sub(r"date QS.*$", "", r.get("date", "")).strip()
        if re.match(r"^\d{4}-\d\d-\d\d \d", date): date = ""   # upload timestamp, not the work's date
        use = "Quote card background" if via else "On-screen image"
        desc = f"{use}: {title or f.split('/')[-1]}" + (f" — {artist}" if artist else "") + (f", {date}" if date else "")
        lic = r.get("license", "")
        typ = r.get("type") or ("Public domain (CC0)" if lic == "CC0" else "Public domain" if lic.startswith("Public domain") else lic or "⚠ NOT CLEARED")
        attr = r.get("attribution") or ("None required (public domain)" if typ.startswith("Public domain") else "⚠ needs licence or replacement")
        w.writerow(["", f"{tc(a)} – {tc(b)}", desc, f.split("/")[-1], r.get("link", ""), r.get("source", ""), typ, attr, r.get("price", "$0" if typ.startswith("Public") else ""), "", "", ""])
print(len(merged), "rows,", len(set(m[3] for m in merged)), "files ->", out)
