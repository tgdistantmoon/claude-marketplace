/* 25_qe_items.jsx — READ-ONLY. ARGS {track, from, to}: lists QE items (incl. Empty) on a video track between frames, vs the DOM clips. */
(function () {
    app.enableQE();
    var q = qe.project.getActiveSequence(), seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
    var qt = q.getVideoTrackAt(ARGS.track);
    for (var i = 0; i < qt.numItems; i++) {
        var it = qt.getItemAt(i), s = Math.round(Number(it.start.secs) * 23.976023976), e = Math.round(Number(it.end.secs) * 23.976023976);
        if (e >= ARGS.from && s <= ARGS.to) o.push("QE  " + it.type + " '" + it.name + "' f" + s + "-f" + e);
    }
    var tr = seq.videoTracks[ARGS.track];
    for (i = 0; i < tr.clips.numItems; i++) { var c = tr.clips[i], cs = Math.round(Number(c.start.ticks) / tpf), ce = Math.round(Number(c.end.ticks) / tpf);
        if (ce >= ARGS.from && cs <= ARGS.to) o.push("DOM '" + c.name + "' f" + cs + "-f" + ce + " nodeId " + c.nodeId); }
    return o.join("\n");
})();
