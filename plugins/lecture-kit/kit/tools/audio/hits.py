#!/usr/bin/env python3
"""Find musical hits (sharp loudness onsets) in an audio file and print them as sequence frames.
Usage: python3 tools/audio/hits.py <audio> <clip start frame> [--min-rise 6] [--fps 23.976] [--top N] [--json out.json]
  A hit = a 10 ms window whose level jumps >= --min-rise dB above the mean of the previous 60–300 ms, is the loudest
  point within ±120 ms, and sits at or above the local (4 s) median level. Strength = rise dB + (level − local median).
  Frame = clip start + seconds × fps (bed time 0 = clip start). Pure python; decodes to 8 kHz mono with afconvert."""
import array, json, os, statistics, struct, subprocess, sys, tempfile
a = sys.argv[1:]
def opt(n, d): return type(d)(a[a.index(n) + 1]) if n in a else d
src, start = a[0], int(a[1])
MINR, FPS, TOP, JS = opt("--min-rise", 6.0), opt("--fps", 24000 / 1001), opt("--top", 0), opt("--json", "")
SR = 8000; W = SR // 100                                   # 10 ms windows
tmp = os.path.join(tempfile.mkdtemp(), "m.wav")
subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16@8000", "-c", "1", src, tmp], check=True)
d = open(tmp, "rb").read(); i = d.find(b"data"); n = struct.unpack("<I", d[i + 4:i + 8])[0]
x = array.array("h", d[i + 8:i + 8 + n])
import math
E = []
for k in range(len(x) // W):
    seg = x[k * W:(k + 1) * W]
    s = sum(v * v for v in seg) / W
    E.append(10 * math.log10(s / 1073741824 + 1e-12))     # dBFS
hits = []
for k in range(30, len(E) - 12):
    prev = E[k - 30:k - 6]
    rise = E[k] - sum(prev) / len(prev)
    if rise < MINR or E[k] < -70: continue
    if E[k] < max(E[k - 12:k + 13]): continue            # local peak within ±120 ms
    loc = statistics.median(E[max(0, k - 200):k + 200:5])
    if E[k] < loc: continue
    # onset time = first window of the rise (walk back while still rising)
    j = k
    while j > k - 10 and E[j - 1] < E[j] - 1.0: j -= 1
    t = j * 0.01
    hits.append({"t": round(t, 2), "frame": start + round(t * FPS), "level": round(E[k], 1),
                 "rise": round(rise, 1), "strength": round(rise + (E[k] - loc), 1)})
if TOP: hits = sorted(hits, key=lambda h: -h["strength"])[:TOP]; hits.sort(key=lambda h: h["t"])
for h in hits: print(f'{h["frame"]}\t{h["t"]:.2f}s\tlevel {h["level"]}\trise {h["rise"]}\tstrength {h["strength"]}')
if JS: json.dump(hits, open(JS, "w"), indent=0)
print(f"{len(hits)} hits", file=sys.stderr)
