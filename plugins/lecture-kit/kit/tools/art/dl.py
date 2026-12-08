import json, os, sys, time, re, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from wm import api, UA, strip
DEST = os.environ.get("ART_DEST") or sys.exit("set ART_DEST to the lecture's archival wiki folder, e.g. <course>/06_Archival/L01/wiki")
R = json.load(open("final_resolved.json")); log = []
for area, ts in R.items():
    for t in ts:
        d = api({"action": "query", "titles": "File:" + t, "prop": "imageinfo", "iiprop": "url|size|extmetadata"})
        p = next(iter(d["query"]["pages"].values())); ii = p["imageinfo"][0]; md = ii.get("extmetadata", {})
        lic = strip(md.get("LicenseShortName", {}).get("value"))
        row = {"area": area, "file": t, "w": ii["width"], "h": ii["height"], "lic": lic, "page": ii["descriptionurl"],
               "artist": strip(md.get("Artist", {}).get("value"))[:80], "date": strip(md.get("DateTimeOriginal", {}).get("value"))[:40],
               "desc": strip(md.get("ObjectName", {}).get("value"))[:100]}
        if not ("public domain" in lic.lower() or lic.lower().startswith("pd")):
            row["status"] = "SKIPPED (not PD: " + lic + ")"; print(area, row["status"], t, flush=True); log.append(row); continue
        out = os.path.join(DEST, t.replace("/", "_"))
        if os.path.exists(out) and os.path.getsize(out) > 0: row["status"] = "already there"
        else:
            for wait in (60, 120, 300, 600):
                try:
                    data = urllib.request.urlopen(urllib.request.Request(ii["url"], headers=UA), timeout=300).read(); break
                except Exception as e: print("retry", t, e, flush=True); time.sleep(wait)
            else: row["status"] = "FAILED"; log.append(row); continue
            open(out, "wb").write(data); row["status"] = f"downloaded {len(data)//1048576} MB"; time.sleep(15)
        print(area, row["status"], t, flush=True); log.append(row)
json.dump(log, open("dl_log.json", "w"), indent=1, ensure_ascii=False); print("DL DONE")
