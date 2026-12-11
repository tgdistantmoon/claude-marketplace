import json
A = {a["tc"][3:8]: a for a in json.load(open("areas.json"))}
L = json.load(open("art/dl_log.json"))
AV = {"05:08": [("The Departure of Hannibal", "https://artvee.com/dl/the-departure-of-hannibal/", "4093 px HD", "army with elephants on the march; best fit for the mercenary army")],
      "07:32": [("Regulus Returning to Carthage (Lens)", "https://artvee.com/dl/regulus-returning-to-carthage/", "3072 px HD", "same painting as the Wikimedia Lens (1920 px), bigger")],
      "18:00": [("The Roman Fleet Victorious over the Carthaginians at Cape Ecnomus", "https://artvee.com/dl/the-roman-fleet-victorious-over-the-carthaginians-at-the-battle-of-cape-ecnomus/", "6250 px HD", "grey wash drawing; alternative sea image")],
      "25:30": [("Cicero's Tale about Catiline", "https://artvee.com/dl/ciceros-tale-about-catiline/", "13698 px HD", "print of the Maccari Senate scene, which is ALREADY on V2 in the background plates"),
                ("The Catiline Conspiracy", "https://artvee.com/dl/the-catiline-conspiracy/", "4000 px HD", "neoclassical engraving, blue border needs cropping")],
      "31:21": [("A Roman Feast", "https://artvee.com/dl/a-roman-feast/", "4098 px HD", "decadent banquet; exactly the Epicurean beat")],
      "31:51": [("Sacrificing Vestal Virgins", "https://artvee.com/dl/sacrificing-vestal-virgins/", "6780 px HD", "drawing, optional")],
      "33:11": [("Romulus and Remus (Rubens)", "https://artvee.com/dl/romulus-and-remus-2/", "2890 px HD", "founding of Rome")]}
o = ["# L02 art picks: disabled V1 areas", "",
     "Wikimedia files are in `wiki/` under their original Commons names, all public domain (licence re-checked at download).",
     "Artvee links are for downloading while signed in (full res) into `artvee/`.", ""]
for k, a in A.items():
    rows = [r for r in L if r["area"] == k]
    if not rows and k not in AV: continue
    n = len(rows) + len(AV.get(k, [])[:1])
    o += [f"## {a['tc']} · {a['secs']} s", f"> {a['text'][:220]}…", ""]
    for r in rows:
        o.append(f"- **{r['file']}** ({r['w']}×{r['h']}) — {r['artist'] or '?'}, {r['date'] or '?'} — {r['status']} — [source]({r['page']})")
    for t, u, s, note in AV.get(k, []): o.append(f"- Artvee: [{t}]({u}) — {s} — {note}")
    per = a["secs"] / max(1, len(rows))
    o.append(f"- Wikimedia picks alone: about {per:.1f} s each" + ("  ⚠ under 6 s each" if per < 6 else "")); o.append("")
open("/Volumes/TARS/00_Projects/Hillsdale/Online Courses/HOC_MON01 (Montisque)/06_Archival/L02/L02_art_picks.md", "w").write("\n".join(o)); print("written")
