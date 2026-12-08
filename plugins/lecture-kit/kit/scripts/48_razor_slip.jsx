/* 48_razor_slip.jsx — ARGS {tracks:[8,9] (0-based), at, slipIn, dryRun}
   On each track: razors the clip under frame `at`, then slips the RIGHT piece so its source in point is `slipIn`
   (position and length unchanged; keys and masks follow the source). Use it to make a hold piece show a clean,
   already-verified stretch of its nest instead of source frames where inherited out-transition masks/keys sit
   (masks can't be edited by script). Verifies each piece. */
(function () {
    var a = ARGS, o = [];
    app.enableQE();
    var seq = app.project.activeSequence, q = qe.project.getActiveSequence(), tpf = Number(seq.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    function at(tr, f) { for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === f) return tr.clips[i]; return null; }
    for (var n = 0; n < a.tracks.length; n++) {
        var t = a.tracks[n], tr = seq.videoTracks[t], name = "V" + (t + 1), under = null;
        for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) < a.at && F(tr.clips[i].end) > a.at) under = tr.clips[i];
        if (!under && !at(tr, a.at)) throw new Error(name + ": no clip at " + a.at);
        if (a.dryRun) { o.push(name + ": would razor '" + (under || at(tr, a.at)).name + "' at " + a.at + " and slip right piece to in " + a.slipIn); continue; }
        if (under) q.getVideoTrackAt(t).razor(tc(a.at));
        tr = seq.videoTracks[t];
        var R = at(tr, a.at);
        if (!R) throw new Error(name + ": razor failed at " + a.at);
        var e0 = F(R.end), len = e0 - a.at;
        R.outPoint = T(a.slipIn + len); R.inPoint = T(a.slipIn);
        R = at(seq.videoTracks[t], a.at);
        var ok = R && F(R.end) === e0 && F(R.inPoint) === a.slipIn;
        o.push(name + (ok ? " OK " : " FAIL ") + "'" + R.name + "' " + F(R.start) + "-" + F(R.end) + " in " + F(R.inPoint));
        if (!ok) throw new Error(o.join("\n"));
    }
    return o.join("\n");
})();
