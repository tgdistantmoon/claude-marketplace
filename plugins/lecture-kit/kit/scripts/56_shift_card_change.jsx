/* 56_shift_card_change.jsx — ARGS {nest, out:"V5", in:"V6", d (frames, - = earlier), dryRun}
   Moves one existing card change inside a hand-built text nest by d frames: the OUTGOING clip's last two Opacity and
   blur Amount keys (its fade-out) and ALL of the INCOMING clip's Opacity / Amount keys (its fade-in). Only for
   linear keys (the L1 card changes are linear: 13_inspect_nest says "midpoint 0% off linear"); values are kept.
   Refuses if the incoming fade would start before its clip. */
(function () {
    var P = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === P.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + P.nest);
    var tpf = Number(seq.timebase), vt = seq.videoTracks;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function clipOn(layer) { var tr = vt[Number(layer.substr(1)) - 1]; if (tr.clips.numItems !== 1) throw new Error(layer + ": expected 1 clip"); return tr.clips[0]; }
    function comp(clip, re) { for (var k = 0; k < clip.components.numItems; k++) if (re.test(clip.components[k].matchName)) return clip.components[k]; return null; }
    function param(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    function params(clip) { var bl = comp(clip, /Impact_Blur|Gaussian/); return [param(clip.components[0], "Opacity"), bl ? param(bl, "Amount") : null]; }
    function shift(prm, clip, which, label) {   // which: "last2" | "all"
        var ks = prm.getKeys(), sel = which === "all" ? ks : ks.slice(ks.length - 2), moves = [];
        for (var k = 0; k < sel.length; k++) moves.push([F(sel[k]), prm.getValueAtKey(sel[k])]);
        var off = F(clip.start) - F(clip.inPoint), desc = [];
        for (k = 0; k < moves.length; k++) desc.push((moves[k][0] + off) + "->" + (moves[k][0] + off + P.d));
        if (F(clip.start) > moves[0][0] + off + P.d) throw new Error(label + ": would start before its clip");
        if (!P.dryRun) {
            // add the new keys first (removing every key could switch the animation off), then remove old ones
            var nt = {};
            for (k = 0; k < moves.length; k++) nt[moves[k][0] + P.d] = 1;
            if (P.d < 0) for (k = 0; k < moves.length; k++) { var t = T(moves[k][0] + P.d); prm.addKey(t); prm.setValueAtKey(t, moves[k][1], true); }
            else for (k = moves.length - 1; k >= 0; k--) { var t2 = T(moves[k][0] + P.d); prm.addKey(t2); prm.setValueAtKey(t2, moves[k][1], true); }
            for (k = 0; k < moves.length; k++) if (!nt[moves[k][0]]) prm.removeKey(T(moves[k][0]));
        }
        o.push(label + " " + prm.displayName + ": " + desc.join(", "));
    }
    var A = clipOn(P.out), B = clipOn(P["in"]), pa = params(A), pb = params(B);
    shift(pa[0], A, "last2", P.out); shift(pa[1], A, "last2", P.out);
    shift(pb[0], B, "all", P["in"]); shift(pb[1], B, "all", P["in"]);
    return (P.dryRun ? "DRY RUN\n" : "") + o.join("\n");
})();
