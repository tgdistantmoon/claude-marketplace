/* 55_flatten_in_scale.jsx — ARGS {seq, start, tracks:[10,11,12,13] (0-based), which:"in"|"out", comp:"Motion", prop:"Scale", dryRun}
   (comp/prop are display names; L1 "layer pop in" fix uses comp:"Transform", prop:"Scale Height" on the V10 text-scaling layer)
   Client note "no movement, just blur" (L1 030/034/073): on every clip of the given tracks that starts within 40 f
   of `start` (the overlay's V13 start), Motion > Scale's first key (in) or last key (out) gets the VALUE of its
   neighbouring hold key (100), so the layer no longer zooms; the blur/opacity keys are untouched. Key TIMES and
   easing are not changed (only setValueAtKey). Reports old -> new. */
(function () {
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found");
    var tpf = Number(seq.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var n = 0; n < a.tracks.length; n++) {
        var tr = seq.videoTracks[a.tracks[n]];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c]; if (Math.abs(F(cl.start) - a.start) > 40) continue;
            var sc = null;
            for (var k = 0; k < cl.components.numItems && !sc; k++) {
                var cm = cl.components[k]; if (cm.displayName !== (a.comp || "Motion")) continue;
                for (var p = 0; p < cm.properties.numItems; p++) if (cm.properties[p].displayName === (a.prop || "Scale")) sc = cm.properties[p];
            }
            var tag = "V" + (a.tracks[n] + 1) + " '" + cl.name + "' @" + F(cl.start);
            if (!sc || !sc.isTimeVarying()) { o.push(tag + ": no Scale animation"); continue; }
            var ks = sc.getKeys(); if (ks.length < 2) { o.push(tag + ": <2 keys"); continue; }
            var ki = a.which === "out" ? ks.length - 1 : 0, kh = a.which === "out" ? ks.length - 2 : 1;
            var v0 = sc.getValueAtKey(ks[ki]), vh = (a.value !== undefined) ? a.value : sc.getValueAtKey(ks[kh]);   // value: explicit target (e.g. 100)
            if (!a.dryRun && v0 !== vh) sc.setValueAtKey(ks[ki], vh, true);
            o.push(tag + ": Scale key " + (a.which || "in") + " " + v0 + " -> " + vh + (a.dryRun ? " (dry run)" : ""));
        }
    }
    return o.join("\n");
})();
