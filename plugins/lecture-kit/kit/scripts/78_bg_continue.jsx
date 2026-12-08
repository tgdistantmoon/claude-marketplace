/* 78_bg_continue.jsx — ARGS {seq, from, to, bgTrack (0-based, L1 = 10), step (key spacing, default 12), dryRun}
   For overlays shortened by cutting out the middle of the plate (rebuild_overlay shrink), the plate nest's own built-in
   zoom (Transform on an adjustment layer inside "Background Plate- L1 n", e.g. 125 -> 100 over 1399 f) jumps at the cut = pop.
   This keeps the shared nests untouched (the sample overlay uses them too) and instead adds a Transform at the top of each
   LATER plate piece, keyed so  visible zoom = nest zoom x Transform  continues the plate's zoom as if never cut:
     desired(f) = zoom(f - first piece start), nestZ = zoom(source frame), Transform scale = desired / nestZ x 100.
   Keys every `step` frames + piece ends (the ratio isn't linear while the nest is still zooming). First pieces (in 0)
   need nothing. Re-running re-keys from scratch.
   Optional `span` (frames): the overlay is longer than the nest's zoom (L1: 1399 f), so the plate stops zooming part-way.
   With span, desired(f) = z0 -> z1 over `span` frames from the first piece's start, and the FIRST piece is keyed too.
   Optional `zFrom`/`zTo` with span: visible zoom start/end instead of the nest's own (L1 F01: 135 -> 112 so no plate edge shows).
   Optional `firstStart`: the timeline frame where the plate's zoom starts (use it when every piece has in 0, e.g. after
   Replace With Clip, which resets in points; don't slip them back, because the clip's keys move with the source). */
(function () {
    var a = ARGS, BGT = a.bgTrack, STEP = a.step || 12, seq = null, i, j, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    if (app.project.activeSequence.name !== a.seq) throw new Error("make " + a.seq + " the active sequence first (39)");
    app.enableQE();
    var tpf = Number(seq.timebase), vt = seq.videoTracks[BGT];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    var zooms = {};
    function nestZoom(name) {
        if (zooms[name]) return zooms[name];
        var n = null; for (var q = 0; q < app.project.sequences.numSequences; q++) if (app.project.sequences[q].name === name) n = app.project.sequences[q];
        if (!n) throw new Error("nest not found: " + name);
        var ntpf = Number(n.timebase);
        for (var t = 0; t < n.videoTracks.numTracks; t++) { var tr = n.videoTracks[t];
            for (var c = 0; c < tr.clips.numItems; c++) { var cl = tr.clips[c];
                for (var k = 2; k < cl.components.numItems; k++) { var cm = cl.components[k]; if (cm.displayName !== "Transform") continue;
                    for (var p = 0; p < cm.properties.numItems; p++) { var pr = cm.properties[p];
                        if (/Scale/.test(pr.displayName) && pr.isTimeVarying()) { var ks = pr.getKeys();
                            var cs = Math.round(Number(cl.start.ticks) / ntpf), ci = Math.round(Number(cl.inPoint.ticks) / ntpf);
                            var z = { k0: Math.round(Number(ks[0].ticks) / ntpf) - ci + cs, k1: Math.round(Number(ks[ks.length - 1].ticks) / ntpf) - ci + cs,
                                      z0: pr.getValueAtKey(ks[0]), z1: pr.getValueAtKey(ks[ks.length - 1]) };
                            zooms[name] = z; return z; } } } } }
        zooms[name] = { k0: 0, k1: 1, z0: 100, z1: 100 }; return zooms[name];   // no zoom in this nest
    }
    function zAt(z, s) { var u = (s - z.k0) / (z.k1 - z.k0); u = Math.max(0, Math.min(1, u)); return z.z0 + (z.z1 - z.z0) * u; }

    var list = [];
    for (i = 0; i < vt.clips.numItems; i++) { var c0 = vt.clips[i], s0 = F(c0.start); if (s0 >= a.from && s0 <= a.to) list.push(c0); }
    list.sort(function (x, y) { return F(x.start) - F(y.start); });
    var qt = qe.project.getActiveSequence().getVideoTrackAt(BGT), fx = qe.project.getVideoEffectByName("Transform");
    for (i = 0; i < list.length; i++) {
        var pc = list[i], ps = F(pc.start), pe = F(pc.end), pin = F(pc.inPoint), name = pc.projectItem ? pc.projectItem.name : pc.name;
        if (pin === 0 && !a.span && !(a.firstStart && ps > a.firstStart)) continue;
        // walk back through contiguous pieces of the same nest to the first piece (in 0)
        var first = pin === 0 ? pc : null, k2 = i;
        while (!first && k2 > 0 && F(list[k2 - 1].end) === F(list[k2].start) && list[k2 - 1].name === pc.name) { k2--; if (F(list[k2].inPoint) === 0) { first = list[k2]; break; } }
        if (a.firstStart) first = { start: T(a.firstStart) };
        if (!first) { o.push("SKIP " + ps + " " + name + ": no first piece (in 0) directly before it"); continue; }
        var bg0 = F(first.start), z = nestZoom(name), frames = [];
        var want = a.span ? function (d) { var u = Math.max(0, Math.min(1, d / a.span)); var z0 = a.zFrom || z.z0, z1 = a.zTo || z.z1; return z0 + (z1 - z0) * u; } : function (d) { return zAt(z, d); };
        for (var f = ps; f < pe; f += STEP) frames.push(f);
        frames.push(pe);
        var vals = [];
        for (j = 0; j < frames.length; j++) { var fr = frames[j]; vals.push(want(fr - bg0) / zAt(z, pin + fr - ps) * 100); }
        o.push(ps + "-" + pe + " " + name + " (src " + pin + ", plate start " + bg0 + "): pop was " + want(ps - bg0).toFixed(2) + " -> " + zAt(z, pin).toFixed(2) +
               "; Transform " + vals[0].toFixed(2) + " -> " + vals[vals.length - 1].toFixed(2) + " (" + frames.length + " keys)");
        if (a.dryRun) continue;
        var qi = null;
        for (j = 0; j < qt.numItems; j++) { var it = qt.getItemAt(j); if (it.type !== "Empty" && Math.abs(Number(it.start.secs) * 254016000000 / tpf - ps) < 0.5) { qi = it; break; } }
        if (!qi) throw new Error("QE could not find piece at " + ps);
        function piece() { for (var m = 0; m < vt.clips.numItems; m++) if (F(vt.clips[m].start) === ps) return vt.clips[m]; return null; }
        var cl = piece();
        if (cl.components[2].displayName !== "Transform") { qi.addVideoEffect(fx); cl = piece(); }
        var tf = cl.components[2];
        if (tf.displayName !== "Transform") throw new Error("Transform did not land at the top on piece " + ps);
        var sc = null;
        for (j = 0; j < tf.properties.numItems; j++) { var pp = tf.properties[j];
            if (pp.displayName === "Uniform Scale") pp.setValue(true, true);
            if (/Scale Height|^Scale$/.test(pp.displayName)) sc = pp; }
        sc.setTimeVarying(false); sc.setTimeVarying(true);
        for (j = 0; j < frames.length; j++) { var kt = T(pin + frames[j] - ps); sc.addKey(kt); sc.setValueAtKey(kt, vals[j], true); }
    }
    return "OK" + (a.dryRun ? " DRY RUN" : "") + "\n" + o.join("\n");
})();
