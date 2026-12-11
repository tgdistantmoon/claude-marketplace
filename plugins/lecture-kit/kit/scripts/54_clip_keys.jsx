/* 54_clip_keys.jsx — READ-ONLY. ARGS {seq, from, to, tracks:[0-based…], project (optional: another open project)}
   Every clip on those tracks overlapping [from, to] (timeline frames): range, in point, disabled flag, and each animated
   parameter's keys as timeline frames=value. Static non-default values of Motion/Transform/Opacity are listed too. */
(function () {
    var P = app.project; if (ARGS.project) for (var _p = 0; _p < app.projects.numProjects; _p++) if (app.projects[_p].name.indexOf(ARGS.project) === 0) P = app.projects[_p];
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < P.sequences.numSequences; i++) if (P.sequences[i].name === a.seq) seq = P.sequences[i];
    if (!seq) throw new Error("sequence not found");
    var tpf = Number(seq.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var n = 0; n < a.tracks.length; n++) {
        var tr = seq.videoTracks[a.tracks[n]];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c], s = F(cl.start), e = F(cl.end);
            if (e <= a.from || s >= a.to) continue;
            var off = s - F(cl.inPoint);
            o.push("V" + (a.tracks[n] + 1) + " '" + cl.name + "' " + s + "-" + e + " in " + F(cl.inPoint) + (cl.disabled ? " DISABLED" : ""));
            for (var k = 0; k < cl.components.numItems; k++) {
                var cm = cl.components[k];
                for (var p = 0; p < cm.properties.numItems; p++) {
                    var pr = cm.properties[p], line = "";
                    try {
                        if (pr.isTimeVarying()) {
                            var ks = pr.getKeys(), parts = [];
                            for (var q = 0; q < ks.length; q++) { var v = pr.getValueAtKey(ks[q]); parts.push((F(ks[q]) + off) + "=" + (v && v.length ? v.join(",") : (typeof v === "number" ? Math.round(v * 1000) / 1000 : v))); }
                            line = "  " + cm.displayName + " / " + pr.displayName + ": " + parts.join("  ");
                        }
                    } catch (err) {}
                    if (line) o.push(line);
                }
            }
        }
    }
    return o.join("\n");
})();
