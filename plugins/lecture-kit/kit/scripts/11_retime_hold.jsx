/*
 * 11_retime_hold.jsx
 * ARGS: { stackStart (frame where the stack starts = V6 clip start), holdDelta (frames, + longer / - shorter),
 *         firstTrack (5), lastTrack (9) }
 * Changes the hold length of an overlay stack WITHOUT touching any keyframe:
 *   grow   (+d): razor all layers at stackStart+700, move the right halves later by d, extend the left halves by d
 *   shrink (-d): razor at stackStart+310 and stackStart+310+d, delete the middle piece, move the right halves earlier by d
 * The template has no keyframes between stack frames 305 and 1169, so cuts there never split an animation.
 */
(function () {
    var a = ARGS, FIRST = a.firstTrack || 5, LAST = a.lastTrack || 9;
    var S = a.stackStart, D = Math.round(a.holdDelta);
    var CUT = a.cut || a.growCut, SAFE_IN = (D < 0 && CUT) ? CUT : 310, SAFE_OUT = 1165, GROW_CUT = CUT || 700;   // cut: stack-relative hold-cut position (shrink or grow); keep it clear of text changes   // growCut: where the grow cut goes (stack-relative); keep it clear of text cross-fades
    if (!D) return "holdDelta is 0, nothing to do";
    var MAX_GROW = 1146 - GROW_CUT;   // the left piece may not run into the template's first out keyframe (stack +1146)
    if (D > MAX_GROW) throw new Error("Hold can grow by at most " + MAX_GROW + " frames with one cut; asked for " + D + ". Needs a longer template.");
    if (D < 0 && SAFE_IN - D > SAFE_OUT) throw new Error("Hold can shrink by at most " + (SAFE_OUT - SAFE_IN) + " frames; asked for " + (-D));

    app.enableQE();
    var seq = app.project.activeSequence, q = qe.project.getActiveSequence(), tpf = Number(seq.timebase);
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f) * tpf); return t; }
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function clipStartingAt(tr, f) { for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === f) return tr.clips[i]; return null; }
    function clipEndingAt(tr, f) { for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].end) === f) return tr.clips[i]; return null; }
    function clipCovering(tr, f) { for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) < f && F(tr.clips[i].end) > f) return tr.clips[i]; return null; }
    var vt = seq.videoTracks, o = [];

    // sanity: every overlay track has a clip covering the cut points
    var cuts = D > 0 ? [S + GROW_CUT] : [S + SAFE_IN, S + SAFE_IN - D];
    for (var t = FIRST; t <= LAST; t++) for (var c = 0; c < cuts.length; c++)
        if (!clipCovering(vt[t], cuts[c]) && !clipStartingAt(vt[t], cuts[c])) throw new Error("V" + (t + 1) + " has no clip across frame " + cuts[c] + ". Nothing changed.");

    // room check for growing: nothing on the overlay tracks in (stackEnd, stackEnd + D]
    if (D > 0) for (t = FIRST; t <= LAST; t++) {
        var end = runEnd(vt[t], cuts[0]);
        for (var k = 0; k < vt[t].clips.numItems; k++) { var x = vt[t].clips[k];
            if (F(x.start) >= end && F(x.start) < end + D) throw new Error("No room to grow on V" + (t + 1) + " (clip at " + F(x.start) + "). Nothing changed."); }
    }

    // end of the contiguous run of clips through frame f (the stack's end on this track)
    function runEnd(tr, f) {
        var c0 = clipCovering(tr, f) || clipStartingAt(tr, f), e = F(c0.end), more = true;
        while (more) { more = false; var nx = clipStartingAt(tr, e); if (nx) { e = F(nx.end); more = true; } }
        return e;
    }
    function piecesIn(tr, from, to) {   // clips with from <= start < to, in timeline order
        var r = []; for (var i = 0; i < tr.clips.numItems; i++) { var x = tr.clips[i]; if (F(x.start) >= from && F(x.start) < to) r.push(x); } return r;
    }

    for (t = FIRST; t <= LAST; t++) {
        var endBefore = runEnd(vt[t], cuts[0]);
        var qt = q.getVideoTrackAt(t);
        for (c = 0; c < cuts.length; c++) if (!clipStartingAt(seq.videoTracks[t], cuts[c])) qt.razor(tc(cuts[c]));
        var tr = seq.videoTracks[t], p, i;
        if (D > 0) {
            p = piecesIn(tr, cuts[0], endBefore);
            if (!p.length || !clipEndingAt(tr, cuts[0])) throw new Error("Razor failed on V" + (t + 1) + " at " + cuts[0]);
            for (i = p.length - 1; i >= 0; i--) p[i].move(T(D));          // last piece first, so nothing collides
            var left = clipEndingAt(seq.videoTracks[t], cuts[0]);
            left.end = T(cuts[0] + D);
            o.push("V" + (t + 1) + ": cut @" + cuts[0] + ", moved " + p.length + " piece(s) +" + D + ", stack now ends " + runEnd(seq.videoTracks[t], cuts[0]));
        } else {
            var mid = piecesIn(tr, cuts[0], cuts[1]);
            if (!mid.length || !clipStartingAt(tr, cuts[1])) throw new Error("Razor failed on V" + (t + 1));
            for (i = 0; i < mid.length; i++) mid[i].remove(0, 0);
            p = piecesIn(seq.videoTracks[t], cuts[1], endBefore);
            for (i = 0; i < p.length; i++) p[i].move(T(D));                 // first piece first when moving earlier
            o.push("V" + (t + 1) + ": removed " + cuts[0] + "-" + cuts[1] + ", moved " + p.length + " piece(s) " + D + ", stack now ends " + runEnd(seq.videoTracks[t], cuts[0] - 1));
        }
    }
    return o.join("\n");
})();
