"""Speech pause around cut points: for each lecture frame, how long until he starts talking after it (and how long he was
silent before it). Reads the lecture's A1 clips (a1.txt: start,end,inPoint-seconds into the camera nest) and the nest's wav.
usage: python3 pauses.py a1.txt <wav> <nest offset s> frame [frame ...]"""
import sys, wave, math
A = open(sys.argv[1]).read().split("\n"); tpf = int(A[0].split()[1]); FPS = 254016000000 / tpf
clips = [tuple(float(x) for x in l.split(",")) for l in A[1:] if l.strip()]
W = wave.open(sys.argv[2]); SR = W.getframerate(); OFF = float(sys.argv[3])
def src(fr):
    for s, e, i in clips:
        if s <= fr < e: return i + (fr - s) / FPS + OFF
def rms_db(t0, t1):
    W.setpos(max(0, int(t0 * SR))); n = int((t1 - t0) * SR); b = W.readframes(n); acc = 0; k = 0
    for j in range(0, len(b) - 5, 6 * 4):                     # every 4th stereo frame, left channel
        v = int.from_bytes(b[j:j+3], "little", signed=True); acc += v * v; k += 1
    return 20 * math.log10(math.sqrt(acc / max(k, 1)) / 8388608 + 1e-9)
for f in sys.argv[4:]:
    fr = int(f); t = src(fr); tb = src(fr - 1)
    if t is None: print(fr, "no audio"); continue
    STEP = 0.02; after = [rms_db(t + k * STEP, t + (k + 1) * STEP) for k in range(100)]
    before = [rms_db(tb - (k + 1) * STEP, tb - k * STEP) for k in range(50)]
    loud = sorted(after + before)[-20:]; thr = max(-45, sum(loud) / len(loud) - 22)
    on = next((k for k in range(len(after) - 2) if all(x > thr for x in after[k:k+3])), None)
    off = next((k for k in range(len(before) - 2) if all(x > thr for x in before[k:k+3])), None)
    print(f"{fr} speech starts {'>2.0' if on is None else f'{on*STEP:.2f}'}s after cut; silent {'>1.0' if off is None else f'{off*STEP:.2f}'}s before; thr {thr:.0f}dB")
