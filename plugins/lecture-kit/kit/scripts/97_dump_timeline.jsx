/* 97_dump_timeline.jsx — READ-ONLY. ARGS {seq (optional), fx:true to list effect names, project (optional: name of another open project)}
   Every video clip on every track: track, start, end, in, clip name, source name, disabled, effects (non-intrinsic). */
(function () {
    var a = ARGS, P = app.project, i;
    if (a.project) for (i = 0; i < app.projects.numProjects; i++) if (app.projects[i].name.indexOf(a.project) === 0) P = app.projects[i];
    var seq = P.activeSequence;
    if (a.seq) for (i = 0; i < P.sequences.numSequences; i++) if (P.sequences[i].name === a.seq) seq = P.sequences[i];
    var tpf = Number(seq.timebase), o = ["seq " + seq.name + " end " + Math.round(Number(seq.end) / tpf) + " tracks " + seq.videoTracks.numTracks];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var tr = seq.videoTracks[t];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c], pi = cl.projectItem, fx = [];
            if (a.fx) for (var k = 0; k < cl.components.numItems; k++) { var nm = cl.components[k].displayName; if (nm !== "Opacity" && nm !== "Motion" && nm !== "Time Remapping") fx.push(nm); }
            o.push(["V" + (t + 1), F(cl.start), F(cl.end), F(cl.inPoint), cl.name, pi ? pi.name : "", cl.disabled ? "OFF" : "", fx.join("|")].join("\t"));
        }
    }
    return o.join("\n");
})();
