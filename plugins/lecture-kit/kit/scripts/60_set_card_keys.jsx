/* 60_set_card_keys.jsx — ARGS {nest, layer:"V6", opacity:[[frame,value],...], amount:[[frame,value],...], dryRun}
   Puts exact linear Opacity and blur-Amount keys (NEST frames) on the one clip of a card layer, replacing any it has.
   Used after copying a hand-fixed card onto another nest's layer (copy_layer.py brings the source's keys or none):
   e.g. L2 21b V6 got the editor's 21c V6 card, then its own fade-in back (Opacity 164=0 298=100, Amount 194=5 298=0).
   New keys are added before old ones are removed (removing every key can switch the animation off). */
(function () {
    var P = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === P.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + P.nest);
    var tr = seq.videoTracks[Number(P.layer.substr(1)) - 1];
    if (tr.clips.numItems !== 1) throw new Error(P.layer + ": expected 1 clip, found " + tr.clips.numItems);
    var clip = tr.clips[0], tpf = Number(seq.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    var off = F(clip.start) - F(clip.inPoint);                       // nest frame = key frame + off
    function T(nf) { var t = new Time(); t.ticks = String(Math.round((nf - off) * tpf)); return t; }
    function comp(re) { for (var k = 0; k < clip.components.numItems; k++) if (re.test(clip.components[k].matchName)) return clip.components[k]; return null; }
    function param(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    var bl = comp(/Impact_Blur|Gaussian/);
    var jobs = [[param(clip.components[0], "Opacity"), P.opacity], [bl ? param(bl, "Amount") : null, P.amount]];
    for (var n = 0; n < jobs.length; n++) {
        var prm = jobs[n][0], keys = jobs[n][1]; if (!prm || !keys) continue;
        var old = prm.isTimeVarying() ? prm.getKeys() : [], keep = {}, d = [];
        for (var k = 0; k < keys.length; k++) { keep[keys[k][0] - off] = 1; d.push(keys[k][0] + "=" + keys[k][1]); }
        if (!P.dryRun) {
            if (!prm.isTimeVarying()) prm.setTimeVarying(true);
            for (k = 0; k < keys.length; k++) { var t = T(keys[k][0]); prm.addKey(t); prm.setValueAtKey(t, keys[k][1], true); }
            for (k = 0; k < old.length; k++) if (!keep[F(old[k])]) prm.removeKey(old[k]);
        }
        o.push(prm.displayName + ": " + d.join(" ") + " (had " + old.length + " keys)");
    }
    return (P.dryRun ? "DRY RUN\n" : "") + P.nest + " " + P.layer + " clip " + F(clip.start) + "-" + F(clip.end) + "\n" + o.join("\n");
})();
