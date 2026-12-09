/* 86_shift_overlay_edge.jsx — ARGS {seq, S, part:"in"|"out", d, v9End?, noMove?, dryRun}
   Moves an overlay's IN or OUT transition by d frames (d < 0 = earlier) without editing a single keyframe.
   S = start frame of the overlay's first text piece on V12. The overlay = the contiguous chain of V12 clips from S (end E).
   Every piece is a full template copy carrying its own transition keys (and the text masks inside the nest), so:
   - part "in":  V10-V13 head pieces: start += d (setting start alone slides the content: keys ride along, in point kept).
                 V9 "text scaling" clip under the in-transition: slipped (in point -= d), start/end kept.
   - part "out": V10-V13 tail pieces: slipped (in point -= d) and end += d, start kept, so the out keys play d later/earlier.
                 V9 clip under the out-transition: slipped the same way, start/end kept.
   Checks everything before changing anything: room on each track, the V9 keys stay inside their clip, the slipped tail
   still starts in the static hold (source >= 300), the out still starts after the tail piece's start.
   Afterwards re-key the BG zoom with 14 (bgTrack 9, stackStart = first plate piece start - 81) and check 15 = 0.
   Made for Caleb's L2 notes, 2026-12-08. */
(function () {
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), vt = seq.videoTracks, d = a.d;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var x = new Time(); x.ticks = String(Math.round(f * tpf)); return x; }
    function clipsOf(k) { var r = []; for (var j = 0; j < vt[k].clips.numItems; j++) r.push(vt[k].clips[j]); return r; }
    function free(k, x, y) { var c = clipsOf(k); for (var j = 0; j < c.length; j++) if (F(c[j].start) < y && F(c[j].end) > x) return c[j].name + " " + F(c[j].start) + "-" + F(c[j].end); return null; }
    function byStart(k, f) { var c = clipsOf(k); for (var j = 0; j < c.length; j++) if (F(c[j].start) === f) return c[j]; return null; }
    // chain on V12
    var head12 = byStart(11, a.S); if (!head12) throw new Error("no V12 clip starts at " + a.S);
    var E = F(head12.end), grow = true;
    while (grow) { grow = false; var nx = byStart(11, E); if (nx && /^Text - /.test(nx.name)) { E = F(nx.end); grow = true; } }
    var S = a.S, plan = [];
    o.push("overlay " + head12.name + " " + S + "-" + E + "  part " + a.part + "  d " + d);
    if (a.part === "in") {
        for (var k = 9; k <= 12; k++) {
            var c = clipsOf(k), h = null;
            for (var j = 0; j < c.length; j++) { var s = F(c[j].start); if (s >= S - 2 && s <= S + 40 && F(c[j].end) <= E) h = c[j]; }
            if (!h) throw new Error("no head piece on V" + (k + 1));
            var hs = F(h.start), he = F(h.end);
            if (d < 0) { var b = free(k, hs + d, hs); if (b) throw new Error("V" + (k + 1) + " blocked by " + b); }
            if (hs + d > he - 60) throw new Error("V" + (k + 1) + " head piece too short");
            plan.push({ k: k, kind: "move-start", s: hs, e: he, inn: F(h.inPoint), to: hs + d });
        }
        var v9 = null, c9 = clipsOf(8);
        for (j = 0; j < c9.length; j++) if (F(c9[j].start) <= S + 60 && F(c9[j].end) > S + 60) v9 = c9[j];
        if (!v9) throw new Error("no V9 clip under the in-transition (S+60)");
        if (F(v9.start) > S + 42 + d) throw new Error("V9 starts at " + F(v9.start) + ", after its first key would land (" + (S + 42 + d) + "): extend V9's head first");
        plan.push({ k: 8, kind: "slip", s: F(v9.start), e: F(v9.end), inn: F(v9.inPoint) });
    } else {
        for (k = 9; k <= 12; k++) {
            c = clipsOf(k); var t = null;
            for (j = 0; j < c.length; j++) { var e = F(c[j].end); if (e >= E - 2 && e <= E + 2 && F(c[j].start) >= S) t = c[j]; }
            if (!t) throw new Error("no tail piece on V" + (k + 1));
            var ts = F(t.start), te = F(t.end), tin = F(t.inPoint);
            if (E - 209 + d < ts + 10) throw new Error("V" + (k + 1) + ": out would start before the tail piece (" + ts + "): roll the seam first");
            if (tin - d < 300) throw new Error("V" + (k + 1) + ": slipped tail would start at source " + (tin - d) + " (inside the in-transition)");
            if (d > 0) { var b2 = free(k, te, te + d); if (b2) throw new Error("V" + (k + 1) + " blocked by " + b2); }
            plan.push({ k: k, kind: "slip-end", s: ts, e: te, inn: tin });
        }
        c9 = clipsOf(8); v9 = null;
        for (j = 0; j < c9.length; j++) if (F(c9[j].start) <= E - 175 && F(c9[j].end) > E - 175) v9 = c9[j];
        if (!v9) throw new Error("no V9 clip under the out-transition (E-175)");
        if (E - 175 + d < F(v9.start) + 5) throw new Error("V9 out keys would start before its clip (" + F(v9.start) + ")");
        var v9e = F(v9.end), newEnd = null;
        if (a.v9End && a.v9End > v9e) { var b9 = free(8, v9e, a.v9End); if (b9) throw new Error("V9 extension blocked by " + b9); newEnd = a.v9End; v9e = a.v9End; }
        if (E - 92 + d + 5 > v9e) throw new Error("V9 out keys would run past its clip end (" + v9e + "): pass v9End = the next camera/image cut");
        plan.push({ k: 8, kind: "slip", s: F(v9.start), e: F(v9.end), inn: F(v9.inPoint), newEnd: newEnd });
    }
    // rack-focus clips near the moved transition
    var at = a.part === "in" ? S + d : E - 209 + d;
    for (k = 13; k <= 14 && k < vt.numTracks; k++) { var bb = free(k, at - 60, at + 260); if (bb) o.push("NOTE V" + (k + 1) + " near the new transition: " + bb); }
    for (i = 0; i < plan.length; i++) {
        var p = plan[i];
        var how;
        if (p.kind === "move-start") how = " -> start " + p.to;
        else if (p.kind === "slip") how = " -> in " + (p.inn - d) + (p.newEnd ? ", end " + p.newEnd : "");
        else how = " -> in " + (p.inn - d) + ", end " + (p.e + d);
        o.push("V" + (p.k + 1) + " " + p.kind + " " + p.s + "-" + p.e + " in " + p.inn + how);
    }
    if (a.dryRun) return "DRY RUN\n" + o.join("\n");
    for (i = 0; i < plan.length; i++) {
        p = plan[i]; var cl = byStart(p.k, p.s);
        if (p.kind === "move-start") {
            cl.start = T(p.to); cl = byStart(p.k, p.to);
            if (!cl || F(cl.end) !== p.e || F(cl.inPoint) !== p.inn) throw new Error("V" + (p.k + 1) + " move-start check failed: " + (cl ? F(cl.start) + "-" + F(cl.end) + " in " + F(cl.inPoint) : "lost"));
        } else {
            cl.inPoint = T(p.inn - d); cl = byStart(p.k, p.s);
            if (!cl) throw new Error("V" + (p.k + 1) + " lost after slip");
            var wantEnd = p.kind === "slip-end" ? p.e + d : (p.newEnd || p.e);
            if (F(cl.end) !== wantEnd) { cl.end = T(wantEnd); cl = byStart(p.k, p.s); }
            if (!cl || F(cl.end) !== wantEnd || F(cl.inPoint) !== p.inn - d) throw new Error("V" + (p.k + 1) + " slip check failed: " + (cl ? F(cl.start) + "-" + F(cl.end) + " in " + F(cl.inPoint) : "lost"));
        }
        o.push("V" + (p.k + 1) + " ok");
    }
    if (a.noMove && a.part === "out") {     // "rack focus, no movement": the out scale keys take the hold value (times/easing untouched)
        for (i = 0; i < plan.length; i++) {
            p = plan[i]; cl = byStart(p.k, p.s);
            for (var q = 0; q < cl.components.numItems; q++) {
                var cm = cl.components[q], want = p.k === 8 ? ["Transform", "Scale Height"] : ["Motion", "Scale"];
                if (cm.displayName !== want[0]) continue;
                for (var r = 0; r < cm.properties.numItems; r++) {
                    var pr = cm.properties[r]; if (pr.displayName !== want[1] || !pr.isTimeVarying()) continue;
                    var ks = pr.getKeys(); if (!ks || ks.length < 3) continue;
                    var hold = pr.getValueAtKey(ks[ks.length - 2]), last = pr.getValueAtKey(ks[ks.length - 1]);
                    pr.setValueAtKey(ks[ks.length - 1], hold, true);
                    o.push("V" + (p.k + 1) + " " + want[0] + "/" + want[1] + " last key " + last + " -> " + hold);
                }
            }
        }
    }
    var bg = null, cb = clipsOf(9);
    for (j = 0; j < cb.length; j++) { var sb = F(cb[j].start); if (sb >= S + d - 5 && sb <= S + 60 && (!bg || sb < F(bg.start))) bg = cb[j]; }
    if (bg) o.push("re-key BG: 14 {nest:'" + bg.name + "', stackStart:" + (F(bg.start) - 81) + ", bgTrack:9, zoomFrom:125, zoomTo:100, zoomFrames:1399}");
    return o.join("\n");
})();
