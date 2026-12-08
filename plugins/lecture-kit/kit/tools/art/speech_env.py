"""Speech envelope + pauses for a rendered lecture dialogue WAV (mono 16-bit, starts at lecture frame 0).
usage: python3 speech_env.py <wav> <out.json>
Writes {fps, step, thr, db:[...20 ms RMS dB...], pauses:[[start_s, end_s], ...]} — pauses = runs below thr >= 0.18 s."""
import sys, wave, math, array, json
W = wave.open(sys.argv[1]); SR = W.getframerate(); n = W.getnframes(); STEP = 0.02; win = int(SR * STEP)
db = []
while True:
    b = W.readframes(win)
    if not b: break
    a = array.array('h', b); s = sum(x * x for x in a[::4]) / max(1, len(a[::4]))
    db.append(20 * math.log10(math.sqrt(s) / 32768 + 1e-9))
loud = sorted(db)[int(len(db) * 0.90)]; thr = max(-50, loud - 24)
pauses = []; k = 0
while k < len(db):
    if db[k] < thr:
        j = k
        while j < len(db) and db[j] < thr: j += 1
        if (j - k) * STEP >= 0.18: pauses.append([round(k * STEP, 2), round(j * STEP, 2)])
        k = j
    else: k += 1
json.dump({"fps": 24000 / 1001, "step": STEP, "thr": thr, "db": [round(x, 1) for x in db], "pauses": pauses}, open(sys.argv[2], "w"))
print("thr", round(thr, 1), "pauses", len(pauses), "dur", round(len(db) * STEP / 60, 1), "min")
