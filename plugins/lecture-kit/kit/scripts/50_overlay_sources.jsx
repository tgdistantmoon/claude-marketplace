/* 50_overlay_sources.jsx — READ-ONLY. ARGS {tracks:[10,11,12,13] (0-based), seq (optional, default active)}
   Lists every clip on the given tracks with its timeline range, in point, CLIP name and SOURCE project item name.
   Hand-built timelines can have clip names that differ from the nest they show (L1: clip "Text - L1 13" shows nest
   "Text - L1 01"), so scripts must go by the source item, not the clip name. Tab-separated lines. */
(function () {
    var a = ARGS, seq = app.project.activeSequence, i;
    if (a.seq) for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    var tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var n = 0; n < a.tracks.length; n++) {
        var tr = seq.videoTracks[a.tracks[n]];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c], pi = cl.projectItem;
            o.push(["V" + (a.tracks[n] + 1), F(cl.start), F(cl.end), F(cl.inPoint), cl.name, pi ? pi.name : "", cl.disabled ? "DISABLED" : ""].join("\t"));
        }
    }
    return o.join("\n");
})();
