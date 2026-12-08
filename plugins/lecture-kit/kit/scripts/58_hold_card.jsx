/* 58_hold_card.jsx — ARGS {nest, layer:"V4", dryRun}
   Cancels a card's fade-out inside a hand-built text nest: sets EVERY Opacity key to 100 and every blur Amount key to 0
   on the one clip of that layer, so the card holds until the overlay itself goes out. Keys stay (removing all keys
   can switch the animation off); only their values change. Used for note 081 (Text 17's two cards merged into one). */
(function () {
    var P = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === P.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + P.nest);
    var tr = seq.videoTracks[Number(P.layer.substr(1)) - 1];
    if (tr.clips.numItems !== 1) throw new Error(P.layer + ": expected 1 clip");
    var clip = tr.clips[0], tpf = Number(seq.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function comp(re) { for (var k = 0; k < clip.components.numItems; k++) if (re.test(clip.components[k].matchName)) return clip.components[k]; return null; }
    function param(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    var bl = comp(/Impact_Blur|Gaussian/), list = [[param(clip.components[0], "Opacity"), 100], [bl ? param(bl, "Amount") : null, 0]];
    for (var n = 0; n < list.length; n++) {
        var prm = list[n][0]; if (!prm) continue;
        if (!prm.isTimeVarying()) { o.push(prm.displayName + ": not keyed, left alone (" + prm.getValue() + ")"); continue; }
        var ks = prm.getKeys(), d = [];
        for (var k = 0; k < ks.length; k++) { d.push(F(ks[k]) + ":" + prm.getValueAtKey(ks[k]) + "->" + list[n][1]); if (!P.dryRun) prm.setValueAtKey(ks[k], list[n][1], true); }
        o.push(prm.displayName + ": " + d.join(", "));
    }
    return (P.dryRun ? "DRY RUN\n" : "") + P.nest + " " + P.layer + "\n" + o.join("\n");
})();
