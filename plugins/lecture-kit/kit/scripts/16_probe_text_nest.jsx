/* 16_probe_text_nest.jsx — READ-ONLY. ARGS {name}: for every clip in the nest, lists components and params,
   showing string values (truncated) so we can see where the text lives and how it's stored. */
(function () {
    var seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === ARGS.name) seq = app.project.sequences[i];
    if (!seq) throw new Error("not found: " + ARGS.name);
    var tpf = Number(seq.timebase), o = [], MAX = ARGS.max || 400;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var tr = seq.videoTracks[t];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c];
            o.push("V" + (t + 1) + " '" + cl.name + "' f" + F(cl.start) + "-f" + F(cl.end) + (cl.projectItem ? " item='" + cl.projectItem.name + "'" : "") + (cl.isMGT && cl.isMGT() ? " [MOGRT]" : ""));
            for (var k = 0; k < cl.components.numItems; k++) {
                var comp = cl.components[k], ps = [];
                for (var p = 0; p < comp.properties.numItems; p++) {
                    var prm = comp.properties[p], v = "";
                    try { v = prm.getValue(); } catch (e) { v = "<err>"; }
                    if (typeof v === "string" && v.length > 2) ps.push("    " + p + " '" + prm.displayName + "' = " + v.substr(0, MAX).replace(/[\u0000-\u001f]/g, "·"));
                }
                o.push("  [" + comp.displayName + "] " + comp.matchName + (ps.length ? "\n" + ps.join("\n") : ""));
            }
        }
    }
    return o.join("\n");
})();
