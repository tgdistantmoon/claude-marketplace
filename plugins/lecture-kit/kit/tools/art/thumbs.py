import json, sys, time, urllib.request, urllib.parse, io, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__)); from wm import api, UA
R = json.load(open("results.json")); P = json.load(open("pick.json"))
allw = {}
for area, qs in R.items():
    for q, v in qs.items():
        for w in v.get("wiki", []): allw[w["title"]] = w
sel = {}
for a, subs in P.items():
    sel[a] = []
    for s in subs:
        m = [t for t in allw if s in t]
        if m: sel[a].append(max(m, key=lambda t: allw[t]["w"] * allw[t]["h"]))
        else: print("no match", a, s)
titles = sorted({t for v in sel.values() for t in v}); thumb = {}
for i in range(0, len(titles), 40):
    d = api({"action": "query", "titles": "|".join("File:" + t for t in titles[i:i+40]), "prop": "imageinfo", "iiprop": "url", "iiurlwidth": 420})
    norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
    for p in d["query"]["pages"].values():
        if "imageinfo" in p: thumb[norm.get(p["title"], p["title"])[5:]] = p["imageinfo"][0]["thumburl"]
os.makedirs("sheets", exist_ok=True); json.dump(sel, open("sheets/sel.json", "w"), indent=1)
for a, ts in sel.items():
    tiles = []
    for t in ts:
        if t not in thumb: print("no thumb", t); continue
        time.sleep(1.5)
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(thumb[t], headers=UA), timeout=30).read())).convert("RGB")
        im.thumbnail((420, 340)); c = Image.new("RGB", (430, 380), "white"); c.paste(im, (5, 5))
        w = allw[t]; ImageDraw.Draw(c).text((5, 348), f'{len(tiles)+1}. {w["w"]}x{w["h"]} {t[:60]}', fill="black"); tiles.append(c)
    if not tiles: continue
    sheet = Image.new("RGB", (430 * min(3, len(tiles)), 380 * ((len(tiles) + 2) // 3)), "white")
    for k, c in enumerate(tiles): sheet.paste(c, (430 * (k % 3), 380 * (k // 3)))
    sheet.save(f"sheets/{a.replace(':','')}.jpg"); print("sheet", a, len(tiles))
