/* 70_shift_card_change_clips.jsx — ARGS {nest, out:"V4", in:"V6", d:-72, razorAt:500, back, dryRun}
   Moves a card change d frames (negative = earlier) inside a Text nest WITHOUT touching any keyframe or mask:
   - outgoing card (`out`): razors its clip at `razorAt` (a frame inside its static hold, after the intro wipe) and
     slips ONLY the right piece by -d, so the fade-out keys/masks play d earlier while the intro stays put;
   - incoming card (`in`): moves the whole clip by d (keys and masks ride along), then puts its end back where it was.
   Refuses if a track doesn't hold exactly one enabled clip spanning the expected range. Re-opens `back`. */
(function () {
    var a = ARGS, o = [], nest = null, back = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i]; if (s.name === a.nest) nest = s; if (s.name === a.back) back = s;
    }
    if (!nest) throw new Error("nest not found: " + a.nest);
    if (!/^Text - L\d/.test(nest.name)) throw new Error("refused: not a Text nest");
    var tpf = Number(nest.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    function one(tr, name) {
        var c = [], k; for (k = 0; k < tr.clips.numItems; k++) if (!tr.clips[k].disabled) c.push(tr.clips[k]);
        if (c.length !== 1) throw new Error(name + ": expected one enabled clip, found " + c.length); return c[0];
    }
    var ti = Number(a.out.substr(1)) - 1, tj = Number(a["in"].substr(1)) - 1;
    var A = one(nest.videoTracks[ti], a.out), B = one(nest.videoTracks[tj], a["in"]);
    var aS = F(A.start), aE = F(A.end), bS = F(B.start), bE = F(B.end);
    if (!(a.razorAt > aS && a.razorAt < aE)) throw new Error("razorAt outside " + a.out + " " + aS + "-" + aE);
    if (bS + a.d < 0) throw new Error(a["in"] + " would start before 0");
    o.push("before: " + a.out + " " + aS + "-" + aE + " in " + F(A.inPoint) + " | " + a["in"] + " " + bS + "-" + bE + " in " + F(B.inPoint));
    if (a.dryRun) return "DRY RUN\n" + o.join("\n");

    app.project.openSequence(nest.sequenceID);
    app.enableQE();
    var q = qe.project.getActiveSequence();
    if (app.project.activeSequence.name !== nest.name) throw new Error("could not open nest");
    // outgoing card: razor + slip right piece
    q.getVideoTrackAt(ti).razor(tc(a.razorAt));
    var tr = nest.videoTracks[ti], R = null, L = null, k;
    for (k = 0; k < tr.clips.numItems; k++) { if (F(tr.clips[k].start) === a.razorAt) R = tr.clips[k]; if (F(tr.clips[k].end) === a.razorAt) L = tr.clips[k]; }
    if (!R || !L) throw new Error("razor failed on " + a.out);
    var rIn = F(R.inPoint), len = aE - a.razorAt, nIn = rIn - a.d;
    R.outPoint = T(nIn + len); R.inPoint = T(nIn);
    tr = nest.videoTracks[ti]; R = null;
    for (k = 0; k < tr.clips.numItems; k++) if (F(tr.clips[k].start) === a.razorAt) R = tr.clips[k];
    o.push(a.out + " left " + F(L.start) + "-" + F(L.end) + " | right " + F(R.start) + "-" + F(R.end) + " in " + rIn + " -> " + F(R.inPoint));
    // incoming card: move by d, restore end
    B.move(T(a.d));
    B = one(nest.videoTracks[tj], a["in"]);
    if (F(B.end) !== bE) B.end = T(bE);
    B = one(nest.videoTracks[tj], a["in"]);
    o.push(a["in"] + " " + F(B.start) + "-" + F(B.end) + " in " + F(B.inPoint));
    if (back) app.project.openSequence(back.sequenceID);
    return o.join("\n");
})();
