/* 49_set_clip_enabled.jsx — ARGS {seq, track:"V15", starts:[frame,...], enabled:false, dryRun}
   Enables/disables exactly the clips on one track of `seq` that start at the given frames (never deletes).
   Refuses if any start frame has no clip. Returns each clip's name, range and new state. */
(function () {
    var a = ARGS, seq = null, i, k;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), tr = seq.videoTracks[Number(a.track.substr(1)) - 1], picks = [], o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (k = 0; k < a.starts.length; k++) {
        var c = null;
        for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.starts[k]) c = tr.clips[i];
        if (!c) throw new Error(a.track + ": no clip starting at " + a.starts[k]);
        picks.push(c);
    }
    for (k = 0; k < picks.length; k++) {
        if (!a.dryRun) picks[k].disabled = !a.enabled;
        o.push(a.track + " '" + picks[k].name + "' " + F(picks[k].start) + "-" + F(picks[k].end) + (a.dryRun ? " (dry run, now " : " -> ") + (picks[k].disabled ? "disabled" : "enabled") + (a.dryRun ? ")" : ""));
    }
    return o.join("\n");
})();
