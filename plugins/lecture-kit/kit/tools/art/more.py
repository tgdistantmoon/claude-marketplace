import json, sys, time, io, os, urllib.request
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from wm import search, api, UA
Q = json.loads(sys.argv[1]); out = {}
for tag, q in Q.items():
    rs = [r for r in search(q, 15) if r["pd"] and r["w"] * r["h"] > 1.2e6][:6]; out[tag] = rs
    if not rs: print("none", tag); continue
    d = api({"action": "query", "titles": "|".join("File:" + r["title"] for r in rs), "prop": "imageinfo", "iiprop": "url", "iiurlwidth": 420})
    norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
    th = {norm.get(p["title"], p["title"])[5:]: p["imageinfo"][0]["thumburl"] for p in d["query"]["pages"].values() if "imageinfo" in p}
    tiles = []
    for r in rs:
        if r["title"] not in th: continue
        time.sleep(1.5)
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(th[r["title"]], headers=UA), timeout=30).read())).convert("RGB")
        im.thumbnail((420, 340)); c = Image.new("RGB", (430, 380), "white"); c.paste(im, (5, 5))
        ImageDraw.Draw(c).text((5, 348), f'{len(tiles)+1}. {r["w"]}x{r["h"]} {r["title"][:62]}', fill="black"); tiles.append(c)
    s = Image.new("RGB", (430 * min(3, len(tiles)), 380 * ((len(tiles) + 2) // 3)), "white")
    for k, c in enumerate(tiles): s.paste(c, (430 * (k % 3), 380 * (k // 3)))
    s.save(f"sheets/x_{tag}.jpg"); print("sheet", tag, len(tiles))
json.dump(out, open(f"sheets/more_{int(time.time())}.json", "w"), indent=1)
