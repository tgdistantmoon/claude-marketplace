import json, re, time, io, urllib.request, html
from PIL import Image, ImageDraw
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) ArtResearch"}
R = json.load(open("results.json")); urls = {u for a in R.values() for q in a.values() for u in q.get("artvee", [])}
want = ["the-catiline-conspiracy", "cicero-in-catilinam", "ciceros-tale-about-catiline", "a-roman-feast", "banquet-chez-petrone",
        "sacrificing-vestal-virgins", "ceremonies-religieuses-les-sacrifices", "the-departure-of-hannibal", "gli-ostaggi-cartaginesi",
        "the-roman-fleet-victorious", "romulus-and-remus-2", "regulus-returning-to-carthage"]
pick = [next((u for u in sorted(urls) if u.rstrip("/").endswith("/dl/" + w) or ("/dl/" + w) in u), None) for w in want]
tiles, info = [], []
for w, u in zip(want, pick):
    if not u: print("no url", w); continue
    time.sleep(3)
    h = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode("utf8", "ignore")
    img = re.search(r'property="og:image" content="([^"]+)"', h); title = re.search(r"<title>([^<]+)", h)
    size = re.findall(r"(\d{3,5}\s*[x×]\s*\d{3,5})\s*px", h)
    t = html.unescape(title.group(1)) if title else w; info.append((u, t, size[:3])); print(u, "|", t, "|", size[:3])
    if not img: continue
    time.sleep(2)
    im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(img.group(1), headers=UA), timeout=30).read())).convert("RGB")
    im.thumbnail((420, 340)); c = Image.new("RGB", (430, 380), "white"); c.paste(im, (5, 5))
    ImageDraw.Draw(c).text((5, 348), f"{len(tiles)+1}. {t[:66]}", fill="black"); tiles.append(c)
s = Image.new("RGB", (430 * 3, 380 * ((len(tiles) + 2) // 3)), "white")
for k, c in enumerate(tiles): s.paste(c, (430 * (k % 3), 380 * (k // 3)))
s.save("sheets/artvee.jpg"); json.dump(info, open("sheets/artvee.json", "w"), indent=1)
