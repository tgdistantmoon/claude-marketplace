/* 64_stack_layers.jsx — copy the editor's archival effect layers (V5 paper texture, V6 adjustment layer) over other stills.
   ARGS {seq, tracks:[5,6] (1-based), mode, ...}
     targets          : lists V4 clips from bin `bin` and whether tracks are free over each   {bin}
     source {at}      : selects ONLY the clips on `tracks` that start at frame `at` (ready for Edit > Copy)
     target {frame, len}: refuses if anything on `tracks` overlaps [frame, frame+len); deselects all, targets ONLY `tracks`,
                        playhead at frame (ready for Edit > Paste)
     free {frames, len}: read-only, says whether `tracks` are free over [f, f+len) for each f
     trim {start, end}: sets the end of the clip starting at `start` on each of `tracks` (stills/adjustment layers only)
   Hands off during the paste (menu automation). */
(function () {
    var a = ARGS, seq = null, i, t;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    if (app.project.activeSequence.sequenceID !== seq.sequenceID) app.project.openSequence(seq.sequenceID);
    seq = app.project.activeSequence;
    var tpf = Number(seq.timebase), vt = seq.videoTracks, T = a.tracks || [5, 6];
    function F(x) { return Math.round(Number(x.ticks) / tpf); }
    function busy(tr, s, e) { var o = []; for (var k = 0; k < tr.clips.numItems; k++) { var c = tr.clips[k]; if (F(c.start) < e && F(c.end) > s) o.push(F(c.start) + "-" + F(c.end)); } return o; }
    if (a.mode === "targets") {
        var v4 = vt[3], out = [];
        for (i = 0; i < v4.clips.numItems; i++) { var c = v4.clips[i]; if (!c.projectItem || c.projectItem.treePath.indexOf(a.bin) < 0) continue;
            var s = F(c.start), e = F(c.end), b = []; for (t = 0; t < T.length; t++) b = b.concat(busy(vt[T[t] - 1], s, e));
            out.push(s + " " + e + " " + (b.length ? "BUSY " + b.join(",") : "free") + " " + c.name.substr(0, 40)); }
        return out.join("\n");
    }
    if (a.mode === "free") {   // read-only: {frames:[start...], len} -> free/BUSY per start on `tracks`
        var fo = [];
        for (i = 0; i < a.frames.length; i++) { var bb = []; for (t = 0; t < T.length; t++) bb = bb.concat(busy(vt[T[t] - 1], a.frames[i], a.frames[i] + a.len));
            fo.push(a.frames[i] + " " + (bb.length ? "BUSY " + bb.join(",") : "free")); }
        return fo.join("\n");
    }
    var sel = seq.getSelection(); for (i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    if (a.mode === "source") {
        var got = [];
        for (t = 0; t < T.length; t++) { var tr = vt[T[t] - 1]; for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.at) { tr.clips[i].setSelected(true, true); got.push("V" + T[t] + " " + F(tr.clips[i].start) + "-" + F(tr.clips[i].end) + " " + tr.clips[i].name.substr(0, 25)); } }
        if (got.length !== T.length) throw new Error("expected one clip per track at " + a.at + ", got " + got.length);
        return "selected " + got.join(" | ");
    }
    if (a.mode === "target") {
        for (t = 0; t < T.length; t++) { var bz = busy(vt[T[t] - 1], a.frame, a.frame + a.len); if (bz.length) throw new Error("V" + T[t] + " busy at " + bz.join(",")); }
        for (i = 0; i < vt.numTracks; i++) { var on = false; for (t = 0; t < T.length; t++) if (T[t] - 1 === i) on = true; vt[i].setTargeted(on, true); }
        for (i = 0; i < seq.audioTracks.numTracks; i++) seq.audioTracks[i].setTargeted(false, true);
        seq.setPlayerPosition(String(a.frame * tpf));
        return "targeted V" + T.join("+V") + " at " + a.frame;
    }
    if (a.mode === "trim") {
        var r = [];
        for (t = 0; t < T.length; t++) { var tk = vt[T[t] - 1], cl = null;
            for (i = 0; i < tk.clips.numItems; i++) if (F(tk.clips[i].start) === a.start) cl = tk.clips[i];
            if (!cl) { r.push("V" + T[t] + " MISSING at " + a.start); continue; }
            if (!(/Adjustment Layer|paper/i.test(cl.name) || cl.name === "ZOOM")) { r.push("V" + T[t] + " REFUSED (not a still/adjustment layer): " + cl.name); continue; }
            var x = new Time(); x.ticks = String(Math.round(a.end * tpf)); cl.end = x; r.push("V" + T[t] + " " + F(cl.start) + "-" + F(cl.end)); }
        return r.join(" | ");
    }
    throw new Error("unknown mode " + a.mode);
})();
