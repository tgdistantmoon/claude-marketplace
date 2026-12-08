#!/usr/bin/env python3
"""Build a looped music bed as one WAV: the song repeated end to end, each new copy's music starting while the old
copy's tail decays (equal-power fade-out on the old tail, short fade-in on the new start), plus a fade-out at the end.
Usage: python3 tools/audio/loop_bed.py <song (any format afconvert reads)> <out.wav> <bed length s>
          [--start 4.365] [--join 427.0] [--xout 4.0] [--xin 1.0] [--end-fade 3.0]
  --start  : song time where the music begins (first sound)          --join : old copy's time where the next copy's music starts
  --xout   : seconds the old copy fades out from --join              --xin  : seconds the new copy fades in from --start
Bed time 0 = song time 0 of the first copy (so it lines up with a clip placed from the song's start).
Writes 48 kHz stereo 32-bit float. Pure python (no numpy): only fades are done sample by sample."""
import array, math, os, struct, subprocess, sys, tempfile
args = sys.argv[1:]
def opt(n, d): return float(args[args.index(n) + 1]) if n in args else d
song, out, bed_s = args[0], args[1], float(args[2])
START, JOIN, XOUT, XIN, EFADE = opt("--start", 4.365), opt("--join", 427.0), opt("--xout", 4.0), opt("--xin", 1.0), opt("--end-fade", 3.0)
SR, CH = 48000, 2
tmp = os.path.join(tempfile.mkdtemp(), "song.wav")
subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEF32@48000", "-c", "2", song, tmp], check=True)
d = open(tmp, "rb").read(); i = d.find(b"data"); n = struct.unpack("<I", d[i + 4:i + 8])[0]
src = array.array("f", d[i + 8:i + 8 + n]); SL = len(src) // CH
P = int(round((JOIN - START) * SR))                     # samples between copies
N = int(round(bed_s * SR)); cut = int((JOIN + XOUT) * SR)  # a copy is silent after its fade-out ends
s_st, s_j, s_xo, s_xi, s_ef = int(START * SR), int(JOIN * SR), int(XOUT * SR), int(XIN * SR), int(EFADE * SR)
def gain(k, s, t):   # copy k at song sample s, bed sample t
    g = 1.0
    if k > 0 and s < s_st + s_xi: g *= math.sin(math.pi / 2 * max(0.0, (s - s_st) / s_xi))
    if s >= s_j: g *= math.cos(math.pi / 2 * min(1.0, (s - s_j) / s_xo))
    if t >= N - s_ef: g *= math.cos(math.pi / 2 * min(1.0, (t - (N - s_ef)) / s_ef))
    return g
f = open(out, "wb")
f.write(b"RIFF" + struct.pack("<I", 36 + N * CH * 4) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 3, CH, SR, SR * CH * 4, CH * 4, 32) + b"data" + struct.pack("<I", N * CH * 4))
B = SR // 4; t0 = 0; mixed = 0
while t0 < N:
    t1 = min(N, t0 + B)
    act = [k for k in range(N // P + 2) if k * P < t1 and k * P + min(SL, cut) > t0]
    simple = len(act) == 1 and t1 <= N - s_ef
    if simple:
        k = act[0]; s0, s1 = t0 - k * P, t1 - k * P
        simple = (k == 0 or s0 >= s_st + s_xi) and s1 <= s_j and s0 >= 0 and s1 <= SL
    if simple:
        k = act[0]; f.write(src[(t0 - k * P) * CH:(t1 - k * P) * CH].tobytes())
    else:
        blk = array.array("f", bytes(4 * (t1 - t0) * CH))
        for k in act:
            for t in range(max(t0, k * P), min(t1, k * P + min(SL, cut))):
                s = t - k * P; g = gain(k, s, t)
                if g: j = (t - t0) * CH; blk[j] += g * src[s * CH]; blk[j + 1] += g * src[s * CH + 1]
        f.write(blk.tobytes()); mixed += t1 - t0
    t0 = t1
f.close()
print(f"wrote {out}: {N/SR:.2f} s, copies every {P/SR:.3f} s at", [round(k * P / SR, 2) for k in range(1, N // P + 1)], f"; mixed {mixed/SR:.1f} s sample-by-sample")
