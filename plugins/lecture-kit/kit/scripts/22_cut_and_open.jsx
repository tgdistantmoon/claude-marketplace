/* 22_cut_and_open.jsx — ARGS {stackStart, cuts:[310,1140], openAt:1140, by, firstTrack:5, lastTrack:9}
   Razors V6–V10 at stackStart+each cut, then moves every piece of the stack that starts at/after stackStart+openAt
   later by `by` frames (opening a gap). Refuses if there's no room. No keyframe is touched. */
(function () {
    var a = ARGS, FIRST = a.firstTrack || 5, LAST = a.lastTrack || 9, S = a.stackStart;
    app.enableQE();
    var seq = app.project.activeSequence, q = qe.project.getActiveSequence(), tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    function runEnd(tr) { var e = -1, more = true; for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) <= S + 400 && F(tr.clips[i].end) > S) e = F(tr.clips[i].end);
        while (more) { more = false; for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === e) { e = F(tr.clips[i].end); more = true; } } return e; }
    for (var t = FIRST; t <= LAST; t++) {
        var tr = seq.videoTracks[t], end = runEnd(tr);
        for (var c = 0; c < tr.clips.numItems; c++) { var x = tr.clips[c];
            if (F(x.start) >= end && F(x.start) < end + a.by) throw new Error("no room on V" + (t + 1) + ": clip at " + F(x.start)); }
    }
    for (t = FIRST; t <= LAST; t++) {
        var end2 = runEnd(seq.videoTracks[t]);
        for (var k = 0; k < a.cuts.length; k++) {
            var f = S + a.cuts[k], has = false, tr3 = seq.videoTracks[t];
            for (c = 0; c < tr3.clips.numItems; c++) if (F(tr3.clips[c].start) === f) has = true;
            if (!has) q.getVideoTrackAt(t).razor(tc(f));
        }
        var tr4 = seq.videoTracks[t], movers = [];
        for (c = 0; c < tr4.clips.numItems; c++) { var y = tr4.clips[c]; if (F(y.start) >= S + a.openAt && F(y.start) < end2) movers.push(y); }
        for (c = movers.length - 1; c >= 0; c--) movers[c].move(T(a.by));
        o.push("V" + (t + 1) + ": cut at +" + a.cuts.join("/+") + ", moved " + movers.length + " piece(s) +" + a.by);
    }
    return o.join("\n");
})();
