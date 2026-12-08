/* 75_fit_edges.jsx — ARGS {seq, tracks:[0-based], from, to, offset, maxHead:170, maxTail:90, dryRun}
   For a stack built at [from, to] that will be pasted `offset` frames away: on each track, trims the stack's first clip
   head / last clip tail (by RAZOR + remove: setting TrackItem.start MOVES the clip instead of trimming it, 2026-12-07) so that, once pasted, it can't overlap any clip already at the destination. Only pre-roll
   (before the first keys) and post-roll may be trimmed: refuses if a trim would exceed maxHead / maxTail frames. */
(function () {
    var a = ARGS, s = null, o = [], i, t, k;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) s = app.project.sequences[i];
    if (!s) throw new Error("seq"); var tb = Number(s.timebase); function F(x) { return Math.round(Number(x.ticks) / tb); }
    function tc(f) { var q = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; } return p(Math.floor(q / 3600)) + ":" + p(Math.floor(q / 60) % 60) + ":" + p(q % 60) + ":" + p(fr); }
    app.project.openSequence(s.sequenceID); app.enableQE(); var qs = qe.project.getActiveSequence();
    function cutAway(track, at, keepRight) {   // razor at `at`, remove the piece on the unwanted side
        qs.getVideoTrackAt(track).razor(tc(at)); var tr = s.videoTracks[track];
        for (var m = 0; m < tr.clips.numItems; m++) { var c = tr.clips[m];
            if (keepRight && F(c.end) === at && F(c.start) >= a.from) { c.remove(false, false); return; }
            if (!keepRight && F(c.start) === at && F(c.end) <= a.to) { c.remove(false, false); return; } }
        throw new Error("V" + (track + 1) + ": razor piece at " + at + " not found"); }
    var MH = a.maxHead || 170, MT = a.maxTail || 90;
    for (t = 0; t < a.tracks.length; t++) {
        var tr = s.videoTracks[a.tracks[t]], mine = [], other = [];
        for (k = 0; k < tr.clips.numItems; k++) { var c = tr.clips[k], cs = F(c.start), ce = F(c.end);
            if (cs >= a.from && ce <= a.to) mine.push(c); else other.push([cs, ce]); }
        if (!mine.length) continue;
        mine.sort(function (x, y) { return F(x.start) - F(y.start); });
        var h = mine[0], l = mine[mine.length - 1], hs = F(h.start) + a.offset, le = F(l.end) + a.offset, ns = hs, ne = le;
        for (k = 0; k < other.length; k++) {
            if (other[k][1] > hs && other[k][0] < hs + MH + 1) ns = Math.max(ns, other[k][1]);
            if (other[k][0] < le && other[k][1] > le - MT - 1) ne = Math.min(ne, other[k][0]);
        }
        for (k = 0; k < other.length; k++) if (other[k][0] < ne && other[k][1] > ns && !(other[k][1] <= ns || other[k][0] >= ne)) throw new Error("V" + (a.tracks[t] + 1) + ": destination clip " + other[k][0] + "-" + other[k][1] + " inside the overlay");
        if (ns - hs > MH) throw new Error("V" + (a.tracks[t] + 1) + ": head trim " + (ns - hs) + " > " + MH);
        if (le - ne > MT) throw new Error("V" + (a.tracks[t] + 1) + ": tail trim " + (le - ne) + " > " + MT);
        if (ns > hs) { if (!a.dryRun) cutAway(a.tracks[t], ns - a.offset, true); o.push("V" + (a.tracks[t] + 1) + " head +" + (ns - hs)); }
        if (ne < le) { if (!a.dryRun) cutAway(a.tracks[t], ne - a.offset, false); o.push("V" + (a.tracks[t] + 1) + " tail -" + (le - ne)); }
    }
    return (a.dryRun ? "DRY " : "") + (o.length ? o.join("; ") : "no trims needed");
})();
