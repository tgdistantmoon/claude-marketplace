/* 79_v10_edges.jsx — ARGS {seq, track (0-based, L1 V10 = 9), ops:[{kind:"head", start, newStart} | {kind:"tail", start (of the last piece), newEnd}], dryRun}
   Moves the edges of the "Adjustment Layer - text scaling" clips onto camera/image cuts WITHOUT moving their keyframes:
   head = set start, then shift the in point by the same amount (setting start alone slides the content, 2026-12-08);
   tail = set end. Verifies every op (start/end/in) and stops at the first mismatch. Run shrinks before extends. */
(function () {
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), tr = seq.videoTracks[a.track];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var x = new Time(); x.ticks = String(Math.round(f * tpf)); return x; }
    function by(f, which) { for (var k = 0; k < tr.clips.numItems; k++) { var c = tr.clips[k]; if (F(which === "end" ? c.end : c.start) === f) return c; } return null; }
    function free(x, y) { for (var k = 0; k < tr.clips.numItems; k++) { var c = tr.clips[k]; if (F(c.start) < y && F(c.end) > x) return c.name + " " + F(c.start) + "-" + F(c.end); } return null; }
    for (var n = 0; n < a.ops.length; n++) {
        var p = a.ops[n], c = by(p.start, "start");
        if (!c) throw new Error("no clip at " + p.start);
        var s0 = F(c.start), e0 = F(c.end), in0 = F(c.inPoint);
        if (p.kind === "head") {
            var d = p.newStart - s0;
            if (d < 0) { var b = free(p.newStart, s0); if (b) throw new Error("head " + s0 + " -> " + p.newStart + " blocked by " + b); }
            if (a.dryRun) { o.push("head " + s0 + " -> " + p.newStart + " (" + d + ")"); continue; }
            c.start = T(p.newStart); c = by(e0, "end"); c.inPoint = T(in0 + d); c = by(e0, "end");
            if (!c || F(c.start) !== p.newStart || F(c.inPoint) !== in0 + d) throw new Error("head " + s0 + " check failed: " + (c ? F(c.start) + "-" + F(c.end) + " in " + F(c.inPoint) : "clip lost"));
            o.push("head " + s0 + " -> " + p.newStart + " ok (in " + in0 + " -> " + (in0 + d) + ")");
        } else {
            if (p.newEnd > e0) { var b2 = free(e0, p.newEnd); if (b2) throw new Error("tail " + e0 + " -> " + p.newEnd + " blocked by " + b2); }
            if (a.dryRun) { o.push("tail " + e0 + " -> " + p.newEnd + " (" + (p.newEnd - e0) + ")"); continue; }
            c.end = T(p.newEnd); c = by(s0, "start");
            if (!c || F(c.end) !== p.newEnd || F(c.inPoint) !== in0) throw new Error("tail " + e0 + " check failed: " + (c ? F(c.start) + "-" + F(c.end) + " in " + F(c.inPoint) : "clip lost"));
            o.push("tail " + e0 + " -> " + p.newEnd + " ok");
        }
    }
    return "OK" + (a.dryRun ? " DRY RUN" : "") + "\n" + o.join("\n");
})();
