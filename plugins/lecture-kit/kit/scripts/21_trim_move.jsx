/* 21_trim_move.jsx — ARGS {startFrame, length, moveTo, firstTrack:5, lastTrack:9}
   For the clips on V6–V10 starting at startFrame: trims each to `length` frames (end only), then moves it to start at moveTo.
   Refuses if the destination isn't empty. */
(function () {
    var a = ARGS, FIRST = a.firstTrack || 5, LAST = a.lastTrack || 9;
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    var picks = [];
    for (var t = FIRST; t <= LAST; t++) {
        var tr = seq.videoTracks[t], p = null;
        for (var c = 0; c < tr.clips.numItems; c++) if (F(tr.clips[c].start) === a.startFrame) p = tr.clips[c];
        if (!p) throw new Error("no clip on V" + (t + 1) + " at " + a.startFrame);
        if (F(p.end) - a.startFrame < a.length) throw new Error("clip on V" + (t + 1) + " is shorter than " + a.length);
        for (c = 0; c < tr.clips.numItems; c++) { var x = tr.clips[c];
            if (x !== p && F(x.start) < a.moveTo + a.length && F(x.end) > a.moveTo) throw new Error("destination not empty on V" + (t + 1) + " (clip at " + F(x.start) + ")"); }
        picks.push(p);
    }
    for (var i = 0; i < picks.length; i++) {
        picks[i].end = T(a.startFrame + a.length);
        picks[i].move(T(a.moveTo - a.startFrame));
    }
    for (t = FIRST; t <= LAST; t++) {
        var ok = false, tr2 = seq.videoTracks[t];
        for (c = 0; c < tr2.clips.numItems; c++) if (F(tr2.clips[c].start) === a.moveTo && F(tr2.clips[c].end) === a.moveTo + a.length) ok = true;
        o.push("V" + (t + 1) + (ok ? " ok" : " FAILED"));
        if (!ok) throw new Error("trim/move failed on V" + (t + 1) + ": " + o.join(", "));
    }
    return "moved " + picks.length + " clips (" + a.length + " f) to " + a.moveTo;
})();
