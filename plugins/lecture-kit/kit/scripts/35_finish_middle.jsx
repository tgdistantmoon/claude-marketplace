/*
 * 35_finish_middle.jsx — ARGS {nest, layer:"V5"|"V9", on_T, off_T}
 * Run AFTER the card's text is pasted (razored pieces each keep the pasted text).
 * The middle card's built-in off animation is fixed at clip 576-620; this razors the card where it is static and
 * slips the tail piece(s) so the off animation ENDS at off_T (clip(off_T) = 620), filling long holds with static
 * slices (clip 310-560). Adds the off fade keys (Opacity 100->0, blur 0->5 over [off_T-44, off_T]).
 */
(function () {
    var a = ARGS; app.enableQE();
    var seq = null, tpl = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) { var s0 = app.project.sequences[i]; if (s0.name === a.nest) seq = s0; if (s0.name === "Text - L1 16") tpl = s0; }
    app.project.openSequence(seq.sequenceID); seq = app.project.activeSequence;
    var q = qe.project.getActiveSequence(), tpf = Number(seq.timebase), t = Number(a.layer.substr(1)) - 1, o = [];
    function F(x) { return Math.round(Number(x.ticks) / tpf); }
    function T(f) { var x = new Time(); x.ticks = String(Math.round(f * tpf)); return x; }
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    function clipAt(f) { var tr = seq.videoTracks[t]; for (var c = 0; c < tr.clips.numItems; c++) if (F(tr.clips[c].start) === f) return tr.clips[c]; return null; }
    function firstClip(tr) { var b = null; for (var c = 0; c < tr.clips.numItems; c++) if (!b || F(tr.clips[c].start) < F(b.start)) b = tr.clips[c]; return b; }
    var base = F(firstClip(tpl.videoTracks[4]).inPoint);             // V5 base in point (V9 is a copy of V5)
    var card = firstClip(seq.videoTracks[t]), s = F(card.start);
    var M = a.on_T + 60;                                               // first cut: just after the card is fully on (clip ~310)
    // segment boundaries: [M ... off piece], static slices of <= 250 f, last (off) piece <= 300 f
    var cuts = [M], remaining = a.off_T + 2 - M;
    while (remaining > 300) { cuts.push(cuts[cuts.length - 1] + 250); remaining -= 250; }
    for (i = 0; i < cuts.length; i++) q.getVideoTrackAt(t).razor(tc(cuts[i]));
    // slip: static slices show clip 310.., the last piece ends its off animation exactly at off_T
    for (i = 0; i < cuts.length; i++) {
        var pc = clipAt(cuts[i]); if (!pc) throw new Error("razor failed at " + cuts[i]);
        var len = F(pc.end) - F(pc.start), last = i === cuts.length - 1;
        var clipStart = last ? 620 - (a.off_T - cuts[i]) : 310;
        if (clipStart < 303) throw new Error("off piece would start before the card is fully on (" + clipStart + ")");
        pc.outPoint = T(base + clipStart + len); pc.inPoint = T(base + clipStart);
        pc = clipAt(cuts[i]);
        // keys: static slices hold 100/0; the last piece fades off
        var op = pc.components[0].properties[0], am = null;
        for (var k = 0; k < pc.components.numItems; k++) if (/Impact_Blur|Gaussian/.test(pc.components[k].matchName))
            for (var p = 0; p < pc.components[k].properties.numItems; p++) if (pc.components[k].properties[p].displayName === "Amount") am = pc.components[k].properties[p];
        op.setTimeVarying(false); op.setValue(100, true); am.setTimeVarying(false); am.setValue(0, true);
        if (last) {
            var k0 = T(F(pc.inPoint) + (a.off_T - 44) - F(pc.start)), k1 = T(F(pc.inPoint) + a.off_T - F(pc.start));
            op.setTimeVarying(true); op.addKey(k0); op.setValueAtKey(k0, 100, true); op.addKey(k1); op.setValueAtKey(k1, 0, true);
            am.setTimeVarying(true); am.addKey(k0); am.setValueAtKey(k0, 0, true); am.addKey(k1); am.setValueAtKey(k1, 5, true);
        }
        o.push(F(pc.start) + "-" + F(pc.end) + " clip " + clipStart + (last ? " (off ends " + a.off_T + ")" : " (static)"));
    }
    return a.nest + " " + a.layer + ": " + o.join(" | ");
})();
