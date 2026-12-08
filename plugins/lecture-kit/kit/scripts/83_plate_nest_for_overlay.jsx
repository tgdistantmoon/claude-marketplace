/* 83_plate_nest_for_overlay.jsx — ARGS {src, name, dryRun}
   L1 plate nests were shared by several overlays. This gives one overlay its own plate: clones `src` ("Background Plate- L1 n")
   as `name` ("Background Plate - L1 F07", the name 65 accepts), and in the COPY makes the internal zoom static
   (keyed Transform Scale on the V10 adjustment layer -> 100). The zoom is then keyed per overlay on the lecture timeline
   with 78 {span, zFrom, zTo, firstStart}, because Replace With Clip resets every piece's in point to 0.
   Clears the copy's In/Out marks (Replace With Clip From Bin starts at them).
   Reuses `name` if it already exists (only re-checks the zoom and marks). The source nest is never changed. */
(function () {
    var a = ARGS, src = null, dst = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) { var s = app.project.sequences[i]; if (s.name === a.src) src = s; if (s.name === a.name) dst = s; }
    if (!src) throw new Error("source not found: " + a.src);
    if (!/^Background Plate- ?L1 /.test(a.src) || !/^Background Plate - L1 /.test(a.name)) throw new Error("names must be L1 plate nests");
    if (a.dryRun) return "DRY RUN " + (dst ? "reuse " : "clone ") + a.src + " -> " + a.name;
    if (!dst) {
        var before = app.project.sequences.numSequences;
        src.clone();
        for (i = 0; i < app.project.sequences.numSequences; i++) { var c = app.project.sequences[i]; if (c.name === a.src + " Copy" || (c.name.indexOf(a.src) === 0 && c.name !== a.src && c.sequenceID !== src.sequenceID && c.name.indexOf("Copy") > 0)) dst = c; }
        if (!dst || app.project.sequences.numSequences !== before + 1) throw new Error("clone not found after clone()");
        dst.name = a.name; o.push("cloned " + a.src + " -> " + a.name);
    } else o.push("reuse " + a.name);
    // the source nests carry In/Out marks (L1 1: In at 1460); Replace With Clip From Bin starts at the bin item's In, so clear them
    try { dst.projectItem.clearInPoint(); dst.projectItem.clearOutPoint(); } catch (e) { o.push("clear marks failed: " + e); }
    try { dst.setInPoint("0"); } catch (e) {}
    try { o.push("marks now in " + dst.projectItem.getInPoint().seconds.toFixed(2) + " s, out " + dst.projectItem.getOutPoint().seconds.toFixed(2) + " s"); } catch (e) {}
    // Replace With Clip keeps odd in points (L1 F01: 1460 on both pieces), so make the copy long: remove its disabled
    // leftovers (they overlapped when L1 3 was extended and Premiere glitched) and run every base layer (start 0) to `len`.
    var LEN = a.len || 6000, tpf = Number(dst.timebase), rm = 0, ext = 0;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var k0 = 0; k0 < dst.videoTracks.numTracks; k0++) { var t0 = dst.videoTracks[k0];
        for (var c0 = t0.clips.numItems - 1; c0 >= 0; c0--) { var cl0 = t0.clips[c0]; if (cl0.disabled) { cl0.remove(false, false); rm++; } }
        for (c0 = 0; c0 < t0.clips.numItems; c0++) { var cl1 = t0.clips[c0];
            if (F(cl1.start) === 0 && F(cl1.end) < LEN) { var te = new Time(); te.ticks = String(Math.round(LEN * tpf)); cl1.end = te; ext++; if (F(cl1.end) !== LEN) o.push("!! V" + (k0 + 1) + " " + cl1.name + " ends " + F(cl1.end)); } } }
    o.push("removed " + rm + " disabled leftovers, extended " + ext + " layers to " + LEN);
    var n = 0;
    for (var k = 0; k < dst.videoTracks.numTracks; k++) { var tr = dst.videoTracks[k];
        for (var c2 = 0; c2 < tr.clips.numItems; c2++) { var cl = tr.clips[c2];
            for (var m = 0; m < cl.components.numItems; m++) { var cm = cl.components[m]; if (cm.displayName !== "Transform") continue;
                for (var p = 0; p < cm.properties.numItems; p++) { var pr = cm.properties[p];
                    if (/^Scale( Height)?$/.test(pr.displayName) && pr.isTimeVarying()) { pr.setTimeVarying(false); pr.setValue(100, true); n++; } } } } }
    o.push("internal zoom keys made static: " + n);
    return "OK\n" + o.join("\n");
})();
