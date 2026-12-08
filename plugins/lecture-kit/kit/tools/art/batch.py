import json, re, time, urllib.parse, urllib.request, sys
sys.path.insert(0, ".")
import wm
Q = json.load(open("queries.json")); out = {}
def artvee(q):
    time.sleep(3)
    u = "https://artvee.com/?s=" + urllib.parse.quote_plus(q.replace(" painting", ""))
    h = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read().decode("utf8", "replace")
    return sorted(set(re.findall(r'href="(https://artvee.com/dl/[^"]+)"', h)))[:10]
for area, qs in Q.items():
    out[area] = {}
    for q in qs:
        try: w = [r for r in wm.search(q, 10) if r["pd"]]
        except Exception as e: w = [{"error": str(e)}]
        try: a = artvee(q)
        except Exception as e: a = ["error " + str(e)]
        out[area][q] = {"wiki": w, "artvee": a}
        json.dump(out, open("results.json", "w"), indent=1)
    print("done", area, flush=True)
print("ALL DONE")
