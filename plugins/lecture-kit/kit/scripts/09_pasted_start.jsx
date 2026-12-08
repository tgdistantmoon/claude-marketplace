/* 09_pasted_start.jsx — READ-ONLY. ARGS {track, targetFrame}: returns the start frame of the first clip on that video track at/after targetFrame. */
(function () {
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), tr = seq.videoTracks[ARGS.track], best = null;
    for (var i = 0; i < tr.clips.numItems; i++) {
        var f = Math.round(Number(tr.clips[i].start.ticks) / tpf);
        if (f >= ARGS.targetFrame && (best === null || f < best)) best = f;
    }
    if (best === null) throw new Error("no clip on V" + (ARGS.track + 1) + " at/after " + ARGS.targetFrame);
    return best;
})();
