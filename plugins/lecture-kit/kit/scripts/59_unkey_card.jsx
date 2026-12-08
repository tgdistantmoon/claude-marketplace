/* 59_unkey_card.jsx — ARGS {nest, layer:"V4", dryRun}
   Turns animation OFF for the card clip's Opacity (-> 100) and blur Amount (-> 0) so it holds for the whole nest
   clip. Used when 58_hold_card's edited key values did not render (note 081, Text 17: renders kept the old fade). */
(function () {
    var P = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === P.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + P.nest);
    var tr = seq.videoTracks[Number(P.layer.substr(1)) - 1];
    if (tr.clips.numItems !== 1) throw new Error(P.layer + ": expected 1 clip");
    var clip = tr.clips[0];
    function comp(re) { for (var k = 0; k < clip.components.numItems; k++) if (re.test(clip.components[k].matchName)) return clip.components[k]; return null; }
    function param(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    var bl = comp(/Impact_Blur|Gaussian/), list = [[param(clip.components[0], "Opacity"), 100], [bl ? param(bl, "Amount") : null, 0]];
    for (var n = 0; n < list.length; n++) {
        var prm = list[n][0]; if (!prm) continue;
        if (!P.dryRun) { if (prm.isTimeVarying()) prm.setTimeVarying(false); prm.setValue(list[n][1], true); }
        o.push(prm.displayName + ": keyed=" + prm.isTimeVarying() + " value=" + prm.getValue());
    }
    return (P.dryRun ? "DRY RUN\n" : "") + P.nest + " " + P.layer + "\n" + o.join("\n");
})();
