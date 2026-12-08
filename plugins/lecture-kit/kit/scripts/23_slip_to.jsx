/* 23_slip_to.jsx — ARGS {track, startFrame, inFrame}
   Slips the clip on video track `track` starting at startFrame so its source in point is inFrame,
   keeping its position and length on the timeline (keys follow the source, so this restores key alignment). */
(function () {
    var a = ARGS, seq = app.project.activeSequence, tpf = Number(seq.timebase), tr = seq.videoTracks[a.track], clip = null;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.startFrame) clip = tr.clips[i];
    if (!clip) throw new Error("no clip at " + a.startFrame);
    var s0 = F(clip.start), e0 = F(clip.end), len = e0 - s0;
    clip.outPoint = T(a.inFrame + len);
    clip.inPoint = T(a.inFrame);
    var c2 = null; for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.startFrame) c2 = tr.clips[i];
    var r = "V" + (a.track + 1) + " @" + F(c2.start) + "-" + F(c2.end) + " in " + F(c2.inPoint) + " out " + F(c2.outPoint);
    if (!c2 || F(c2.start) !== s0 || F(c2.end) !== e0 || F(c2.inPoint) !== a.inFrame) throw new Error("slip failed: " + r);
    return r;
})();
