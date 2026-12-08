/* 15_sample_bg_zoom.jsx — READ-ONLY. ARGS {stackStart, bgTrack (6)}: samples the BG pieces' Transform scale every N frames
   and checks it against the expected linear zoom (125 -> 100 over 1399 f from BG start, then 100). Also lists effect order. */
(function () {
    var a = ARGS, BGT = a.bgTrack || 6, STEP = a.step || 37;
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), vt = seq.videoTracks[BGT], o = [], worst = 0;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    var pieces = [];
    for (var i0 = 0; i0 < vt.clips.numItems; i0++) { var x0 = vt.clips[i0], s0 = F(x0.start);
        if (s0 >= a.stackStart && s0 <= a.stackStart + 400 && (!pieces.length || s0 < F(pieces[0].start))) pieces = [x0]; }
    var grow = pieces.length > 0;                      // follow by timeline position (list order isn't time order after pastes)
    while (grow) { grow = false; var e0 = F(pieces[pieces.length - 1].end);
        for (i0 = 0; i0 < vt.clips.numItems; i0++) if (F(vt.clips[i0].start) === e0) { pieces.push(vt.clips[i0]); grow = true; break; } }
    var bg0 = F(pieces[0].start), bgLen = F(pieces[pieces.length - 1].end) - bg0, START = Math.max(125, 100 + 25 / 1399 * bgLen);
    for (i = 0; i < pieces.length; i++) {
        var pc = pieces[i], ps = F(pc.start), pe = F(pc.end), pin = F(pc.inPoint), names = [], tf = null;
        for (var c = 0; c < pc.components.numItems; c++) { names.push(pc.components[c].displayName); if (pc.components[c].displayName === "Transform") tf = pc.components[c]; }
        o.push("piece " + ps + "-" + pe + ": [" + names.join(" | ") + "]");
        var sc = null; for (var p = 0; p < tf.properties.numItems; p++) if (/Scale Height|^Scale$/.test(tf.properties[p].displayName)) { sc = tf.properties[p]; break; }
        var samples = [];
        for (var f = ps; f <= pe - 1; f += STEP) samples.push(f);
        samples.push(pe - 1);
        for (var s = 0; s < samples.length; s++) {
            var tm = new Time(); tm.ticks = String((pin + samples[s] - ps) * tpf);
            var got = sc.getValueAtTime(tm), d = samples[s] - bg0, exp = START - (25 / 1399) * d;
            worst = Math.max(worst, Math.abs(got - exp));
        }
    }
    o.push("max deviation from the template's linear zoom: " + worst.toFixed(4) + " (scale %)");
    return o.join("\n");
})();
