/* 32_list_clip_state.jsx — READ-ONLY. ARGS {nest}: every clip's track, range, in point, enabled state and Opacity keys. */
(function () {
    var seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === ARGS.nest) seq = app.project.sequences[i];
    var tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var tr = seq.videoTracks[t];
        for (var c = 0; c < tr.clips.numItems; c++) {
            var cl = tr.clips[c], ks = [], op = null;
            try { for (var q = 0; q < cl.components.numItems; q++) if (cl.components[q].matchName === "AE.ADBE Opacity") op = cl.components[q].properties[0]; } catch (e) {}
            if (op && op.isTimeVarying()) { var k = op.getKeys(); for (var n = 0; k && n < k.length; n++) ks.push((F(cl.start) + F(k[n]) - F(cl.inPoint)) + "=" + Math.round(op.getValueAtKey(k[n]))); }
            o.push("V" + (t + 1) + " '" + cl.name + "' f" + F(cl.start) + "-f" + F(cl.end) + " in " + F(cl.inPoint) + (cl.disabled ? " DISABLED" : " enabled") +
                   " opacity " + (!op ? "n/a" : op.isTimeVarying() ? "keys " + ks.join(" ") : op.getValue()) + " track " + (tr.isMuted() ? "MUTED" : "on"));
        }
    }
    return o.join("\n");
})();
