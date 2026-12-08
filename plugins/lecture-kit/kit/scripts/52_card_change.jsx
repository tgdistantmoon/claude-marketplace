/* 52_card_change.jsx — ARGS {nest, out:"V4", in:"V6", E, dryRun}
   Splits one card into two inside a hand-built text nest (L1): the `in` layer's clip is ENABLED (it may be a leftover
   the editor disabled), both clips' Opacity / blur Amount keys are replaced with the house cross-fade (linear, as in
   the editor's own L1 25 card changes and 27_setup_cards):
     outgoing: Opacity 100->0 and blur 0->5 over [E-131, E-37]
     incoming: Opacity 0->100 over [E-134, E], blur 5->0 over [E-104, E]   (E = incoming card fully in, nest frames)
   Touches nothing else (no other layer is disabled or moved). Refuses on the template nest outside the L1 project. */
(function () {
    var P = ARGS, seq = null, i, o = [];
    if (/L1 16$/.test(P.nest) && !/_L0?1_/.test(app.project.name)) throw new Error("refusing to edit the template nest");
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === P.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + P.nest);
    var tpf = Number(seq.timebase), vt = seq.videoTracks, E = P.E;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function clipOn(layer) { var tr = vt[Number(layer.substr(1)) - 1]; if (tr.clips.numItems !== 1) throw new Error(layer + ": expected exactly 1 clip, found " + tr.clips.numItems); return tr.clips[0]; }
    function comp(clip, re) { for (var k = 0; k < clip.components.numItems; k++) if (re.test(clip.components[k].matchName)) return clip.components[k]; return null; }
    function param(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    function keyAt(prm, clip, f, v) { var kt = T(F(clip.inPoint) + f - F(clip.start)); prm.addKey(kt); prm.setValueAtKey(kt, v, true); }
    var A = clipOn(P.out), B = clipOn(P["in"]);
    if (F(B.start) > E - 134) throw new Error(P["in"] + " clip starts at " + F(B.start) + ", after the fade-in start " + (E - 134));
    if (F(A.end) < E) throw new Error(P.out + " clip ends before the change");
    var pa = [], cl = [A, B];
    for (i = 0; i < 2; i++) {
        var op = param(cl[i].components[0], "Opacity"), bl = comp(cl[i], /Impact_Blur|Gaussian/), am = bl ? param(bl, "Amount") : null;
        if (!op || !am) throw new Error((i ? P["in"] : P.out) + ": Opacity or blur Amount not found");
        pa.push([op, am]);
    }
    o.push((P.dryRun ? "DRY RUN " : "") + P.nest + ": " + P.out + " f" + F(A.start) + "-" + F(A.end) + " out [" + (E - 131) + "," + (E - 37) + "], " +
           P["in"] + " f" + F(B.start) + "-" + F(B.end) + (B.disabled ? " (was disabled)" : "") + " in [" + (E - 134) + "," + E + "]");
    if (P.dryRun) return o.join("\n");
    B.disabled = false;
    var op = pa[0][0], am = pa[0][1];
    op.setTimeVarying(false); op.setValue(100, true); am.setTimeVarying(false); am.setValue(0, true);
    op.setTimeVarying(true); keyAt(op, A, E - 131, 100); keyAt(op, A, E - 37, 0);
    am.setTimeVarying(true); keyAt(am, A, E - 131, 0); keyAt(am, A, E - 37, 5);
    op = pa[1][0]; am = pa[1][1];
    op.setTimeVarying(false); op.setValue(100, true); am.setTimeVarying(false); am.setValue(0, true);
    op.setTimeVarying(true); keyAt(op, B, E - 134, 0); keyAt(op, B, E, 100);
    am.setTimeVarying(true); keyAt(am, B, E - 104, 5); keyAt(am, B, E, 0);
    o.push("done; " + P["in"] + " enabled");
    return o.join("\n");
})();
