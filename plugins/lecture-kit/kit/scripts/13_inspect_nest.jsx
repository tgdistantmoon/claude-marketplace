/*
 * 13_inspect_nest.jsx — READ-ONLY
 * ARGS: { name }  — lists the clips, effects and keyframes INSIDE a nested sequence (by sequence name),
 * with keyframe times in the nest's own frames, plus a linear-vs-eased check on each animated segment.
 */
(function () {
    var seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === ARGS.name) seq = app.project.sequences[i];
    if (!seq) throw new Error("Sequence not found: " + ARGS.name);
    var tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    o.push("Nest '" + seq.name + "': end frame " + Math.round(Number(seq.end) / tpf) + ", " + seq.videoTracks.numTracks + " video tracks");
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var tr = seq.videoTracks[t];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c], cs = F(cl.start), ci = F(cl.inPoint);
            o.push("V" + (t + 1) + " '" + cl.name + "' f" + cs + "-f" + F(cl.end) + " in f" + ci);
            for (var k = 0; k < cl.components.numItems; k++) {
                var comp = cl.components[k];
                for (var p = 0; p < comp.properties.numItems; p++) {
                    var prm = comp.properties[p];
                    if (!prm.isTimeVarying()) continue;
                    var ks = prm.getKeys(), parts = [];
                    for (var n = 0; ks && n < ks.length; n++) {
                        var v = prm.getValueAtKey(ks[n]);
                        parts.push("f" + (cs + F(ks[n]) - ci) + "=" + (v instanceof Array ? "[" + v.join(",") + "]" : v));
                    }
                    var ease = "";
                    if (ks && ks.length >= 2) {
                        var v0 = prm.getValueAtKey(ks[0]), v1 = prm.getValueAtKey(ks[1]);
                        if (typeof v0 === "number" && v0 !== v1) {
                            var tm = new Time(); tm.ticks = String(Math.round((Number(ks[0].ticks) + Number(ks[1].ticks)) / 2));
                            ease = "  (midpoint " + Math.round((prm.getValueAtTime(tm) - (v0 + v1) / 2) / (v1 - v0) * 100) + "% off linear)";
                        }
                    }
                    o.push("    " + comp.displayName + " / " + prm.displayName + ": " + parts.join("  ") + ease);
                }
            }
        }
    }
    return o.join("\n");
})();
