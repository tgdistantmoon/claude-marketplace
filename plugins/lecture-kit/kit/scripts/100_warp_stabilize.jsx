/* 100_warp_stabilize.jsx — ARGS {nest, track (1-based), back (lecture seq), mode:"list"|"add"|"set", param, value, clip (0-based, only when the track holds several R3D clips)}
   Camera-shake notes (L6, 2026-12-09): Warp Stabilizer goes on the R3D clip INSIDE the nest (one clip per nest).
   list: show the R3D clip and the Warp Stabilizer params if present.  add: add Warp Stabilizer (refuses if already there).
   set: setValue on the named Warp param (e.g. param "Result", value 1 = No Motion). Re-opens `back` at the end. */
(function () {
    app.enableQE();
    var a = ARGS, s = null, back = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) { var q = app.project.sequences[i]; if (q.name === a.nest) s = q; if (q.name === a.back) back = q; }
    if (!s || !back) throw new Error("nest or back sequence not found");
    app.project.openSequence(s.sequenceID); s = app.project.activeSequence;
    var tr = s.videoTracks[a.track - 1], cl = null, idx = -1;
    if (a.clip === undefined) {
        for (i = 0; i < tr.clips.numItems; i++) if (/\.r3d$/i.test(tr.clips[i].name)) { cl = tr.clips[i]; idx = i; }
        if (!cl || tr.clips.numItems !== 1) throw new Error("expected exactly one R3D clip on V" + a.track + ", clips=" + tr.clips.numItems + " (pass clip:index)");
    } else {
        if (a.clip >= tr.clips.numItems || !/\.r3d$/i.test(tr.clips[a.clip].name)) throw new Error("clip " + a.clip + " is not an R3D on V" + a.track);
        cl = tr.clips[a.clip]; idx = a.clip;
    }
    function warp() { for (var k = 0; k < cl.components.numItems; k++) if (cl.components[k].displayName === "Warp Stabilizer") return cl.components[k]; return null; }
    o.push("clip " + cl.name + " in " + s.name + " V" + a.track);
    if (a.mode === "add") {
        if (warp()) throw new Error("Warp Stabilizer already on this clip");
        var qt = qe.project.getActiveSequence().getVideoTrackAt(a.track - 1), qi = null;
        var nth = -1; for (i = 0; i < qt.numItems; i++) { var it = qt.getItemAt(i); if (it.type === "Empty") continue; nth++; if (nth === idx && /\.r3d$/i.test(it.name)) qi = it; }
        if (!qi) throw new Error("QE item not found");
        qi.addVideoEffect(qe.project.getVideoEffectByName("Warp Stabilizer"));
        cl = s.videoTracks[a.track - 1].clips[idx];
        o.push("added");
    }
    var w = warp();
    if (a.mode === "set") { if (!w) throw new Error("no Warp Stabilizer"); var hit = false;
        for (i = 0; i < w.properties.numItems; i++) if (w.properties[i].displayName === a.param) { w.properties[i].setValue(a.value, true); hit = true; }
        if (!hit) throw new Error("param not found: " + a.param); }
    w = warp();
    o.push("effects: " + (function () { var r = []; for (var k = 0; k < cl.components.numItems; k++) r.push(cl.components[k].displayName); return r.join(" | "); })());
    if (w) for (i = 0; i < w.properties.numItems; i++) { var p = w.properties[i], v = ""; try { v = p.getValue(); } catch (e) { v = "?"; } o.push("  " + i + " " + p.displayName + " = " + v); }
    app.project.openSequence(back.sequenceID);
    return o.join("\n");
})();
