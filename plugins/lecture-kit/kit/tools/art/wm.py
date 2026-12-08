"""Wikimedia Commons search: public-domain images only. usage: python3 -I wm.py "query" [n]"""
import json, re, sys, urllib.parse, urllib.request
UA = {"User-Agent": "ArtResearchBot/1.0 (public-domain image research)"}
import time, urllib.error
def api(params):
    u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({**params, "format": "json"})
    for wait in (3, 10, 30, 60):          # be polite: one request at a time, back off on 429
        time.sleep(wait if wait > 3 else 3)
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30))
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(wait)
    raise RuntimeError("Wikimedia still rate-limiting; try later")
def strip(h): return re.sub(r"<[^>]+>", "", h or "").strip()
def search(q, n=12):
    d = api({"action": "query", "generator": "search", "gsrsearch": q + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": n,
             "prop": "imageinfo", "iiprop": "url|size|extmetadata"})
    out = []
    for p in sorted(d.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0)):
        ii = p["imageinfo"][0]; md = ii.get("extmetadata", {})
        lic = strip(md.get("LicenseShortName", {}).get("value")); cats = md.get("Categories", {}).get("value", "")
        pd = "public domain" in lic.lower() or lic.lower().startswith("pd")
        photo = bool(re.search(r"photograph|statue|sculpture|bust|building|architecture", (p["title"] + cats).lower()))
        out.append({"title": p["title"][5:], "w": ii["width"], "h": ii["height"], "pd": pd, "lic": lic, "photo_hint": photo,
                    "artist": strip(md.get("Artist", {}).get("value"))[:60], "date": strip(md.get("DateTimeOriginal", {}).get("value"))[:30],
                    "url": ii["url"], "page": ii["descriptionurl"]})
    return out
if __name__ == "__main__":
    for r in search(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 12):
        if r["pd"]: print(f'{r["w"]}x{r["h"]} | {r["title"][:95]} | {r["artist"]} | {r["date"]}{" | PHOTO?" if r["photo_hint"] else ""}')
