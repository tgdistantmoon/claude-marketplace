/* 98_clip_markers.jsx — READ-ONLY. ARGS {seq, track (0-based), start (frame), project (optional: another open project)}
   Clip markers on the source item of the clip at `start`, as source frames and as timeline frames. */
(function () {
    var P = app.project; if (ARGS.project) for (var _p = 0; _p < app.projects.numProjects; _p++) if (app.projects[_p].name.indexOf(ARGS.project) === 0) P = app.projects[_p];
    var a = ARGS, seq = P.activeSequence, i;
    if (a.seq) for (i = 0; i < P.sequences.numSequences; i++) if (P.sequences[i].name === a.seq) seq = P.sequences[i];
    var tpf = Number(seq.timebase); function F(t) { return Math.round(Number(t.ticks) / tpf); }
    var tr = seq.videoTracks[a.track], o = [];
    for (i = 0; i < tr.clips.numItems; i++) {
        var c = tr.clips[i]; if (F(c.start) !== a.start) continue;
        o.push("clip " + c.name + " " + F(c.start) + "-" + F(c.end) + " in " + F(c.inPoint));
        var ms = c.projectItem.getMarkers(); o.push("markers " + ms.numMarkers);
        for (var m = ms.getFirstMarker(); m; m = ms.getNextMarker(m)) {
            var sf = Math.round(Number(m.start.ticks) / tpf);
            o.push("  src " + sf + " -> timeline " + (F(c.start) + sf - F(c.inPoint)) + " '" + m.name + "' " + m.comments);
        }
    }
    return o.join("\n");
})();
