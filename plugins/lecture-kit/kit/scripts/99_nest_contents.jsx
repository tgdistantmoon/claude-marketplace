/* 99_nest_contents.jsx — READ-ONLY. ARGS {names:[sequence names], project (optional: another open project)}
   For each sequence: every video clip (track, range, name, media path tail, effects) and how many times the sequence
   is used as a clip in other sequences' video tracks (shared-nest check). */
(function () {
    var a = ARGS, o = [], i, k, t, c;
    function F(s, x) { return Math.round(Number(x.ticks) / Number(s.timebase)); }
    var P = app.project; if (a.project) for (i = 0; i < app.projects.numProjects; i++) if (app.projects[i].name.indexOf(a.project) === 0) P = app.projects[i];
    var seqs = P.sequences;
    for (var n = 0; n < a.names.length; n++) {
        var s = null; for (i = 0; i < seqs.numSequences; i++) if (seqs[i].name === a.names[n]) s = seqs[i];
        if (!s) { o.push("== " + a.names[n] + " NOT FOUND"); continue; }
        var uses = [];
        for (i = 0; i < seqs.numSequences; i++) { var q = seqs[i]; for (t = 0; t < q.videoTracks.numTracks; t++) { var tr = q.videoTracks[t];
            for (k = 0; k < tr.clips.numItems; k++) { c = tr.clips[k]; if (c.projectItem && c.projectItem.nodeId === s.projectItem.nodeId) uses.push(q.name + "@V" + (t + 1) + ":" + F(q, c.start)); } } }
        o.push("== " + s.name + "  used in: " + uses.join(", "));
        for (t = 0; t < s.videoTracks.numTracks; t++) { var vt = s.videoTracks[t];
            for (k = 0; k < vt.clips.numItems; k++) { c = vt.clips[k]; var fx = [];
                for (var m = 0; m < c.components.numItems; m++) { var d = c.components[m].displayName; if (d !== "Opacity" && d !== "Motion") fx.push(d); }
                var p = c.projectItem ? c.projectItem.getMediaPath() : ""; p = p ? p.split("/").slice(-1)[0] : "";
                o.push("  V" + (t + 1) + " " + F(s, c.start) + "-" + F(s, c.end) + " " + c.name + " [" + p + "] " + fx.join("|") + (c.disabled ? " OFF" : "")); } } }
    return o.join("\n");
})();
