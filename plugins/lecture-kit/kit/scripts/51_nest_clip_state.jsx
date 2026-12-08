/* 51_nest_clip_state.jsx — READ-ONLY. ARGS {nest}
   Per clip in the nest: track, range, disabled flag, and each component's matchName with its non-animated param values
   (Text component Position / Source Text when readable). Used to see why a card layer draws nothing. */
(function () {
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + a.nest);
    var tpf = Number(seq.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var tr = seq.videoTracks[t];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c];
            o.push("V" + (t + 1) + " f" + F(cl.start) + "-f" + F(cl.end) + (cl.disabled ? " DISABLED" : "") + " track muted=" + (tr.isMuted ? tr.isMuted() : "?"));
            for (var k = 0; k < cl.components.numItems; k++) {
                var cm = cl.components[k], ps = [];
                for (var p = 0; p < cm.properties.numItems; p++) {
                    var pr = cm.properties[p], v = "";
                    try { if (!pr.isTimeVarying()) { v = pr.getValue(); if (typeof v === "string" && v.length > 120) v = v.substr(0, 120) + "…"; } else v = "(anim)"; } catch (e) { v = "?"; }
                    if (pr.displayName) ps.push(pr.displayName + "=" + v);
                }
                o.push("   " + cm.matchName + ": " + ps.join(" | "));
            }
        }
    }
    return o.join("\n");
})();
