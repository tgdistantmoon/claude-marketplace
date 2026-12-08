/*
 * 34_setup_cards_seq.jsx — sequential card layout (user rules 2026-12-01, revision 2)
 * ARGS: one entry of quotes/L2_cards2.json "nests": {nest, end, v6_end?, v5_from?, cards:[{layer, on_T, off_T, static?}]}
 * Uses the template's own text layers and their built-in fade + MASK animations (clip time, measured):
 *   V4 first : on from start; off animation ends at clip 614   -> slip so clip(off_T) = 614; Opacity 100->0, blur 0->5 over [off_T-94, off_T]
 *   V6 last  : on animation visible from clip 150, full at 222   -> clip(on_T) = 150; Opacity 0->100 over [on_T-62, on_T+72], blur 5->0 over [on_T-32, on_T+72]
 *   V5 / V9 middle: on visible from clip 250, full at 303        -> clip(on_T) = 250; Opacity 0->100 & blur 5->0 over [on_T-51, on_T+53]
 *                   (its OFF is set after the paste by 35_finish_middle.jsx: razor + slip so clip(off_T) = 620)
 *   single   : V6 slipped +240 (fully on throughout);  static V5 (L2 21): slipped +310
 * Every other text layer (V2, V3, V7, unused card layers) is disabled, never deleted. Template is never touched.
 */
(function () {
    var P = ARGS;
    if (/L1 16$/.test(P.nest)) throw new Error("refusing to edit the template nest");
    var seq = null, tpl = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) {
        var s0 = app.project.sequences[i];
        if (s0.name === P.nest) seq = s0;
        if (s0.name === "Text - L1 16") tpl = s0;
    }
    if (!seq) throw new Error("nest not found: " + P.nest);
    var tpf = Number(seq.timebase), vt = seq.videoTracks, o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function idx(layer) { return Number(layer.substr(1)) - 1; }
    function firstClip(tr) { var b = null; for (var c = 0; c < tr.clips.numItems; c++) if (!b || F(tr.clips[c].start) < F(b.start)) b = tr.clips[c]; return b; }
    var BASE = { V4: F(firstClip(tpl.videoTracks[3]).inPoint), V5: F(firstClip(tpl.videoTracks[4]).inPoint), V6: F(firstClip(tpl.videoTracks[5]).inPoint) };
    BASE.V9 = BASE.V5;                                             // V9 is a copy of V5
    function comp(clip, re) { for (var k = 0; k < clip.components.numItems; k++) if (re.test(clip.components[k].matchName)) return clip.components[k]; return null; }
    function param(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    function key(prm, clip, nestFrame, value) { var f = Math.max(F(clip.start), Math.min(F(clip.end), nestFrame)); var kt = T(F(clip.inPoint) + f - F(clip.start)); prm.addKey(kt); prm.setValueAtKey(kt, value, true); }

    // 1. disable every text layer except the attribution (V8)
    var all = ["V2", "V3", "V4", "V5", "V6", "V7", "V9"];
    for (i = 0; i < all.length; i++) { var t0 = idx(all[i]); if (t0 >= vt.numTracks) continue;
        for (var c = 0; c < vt[t0].clips.numItems; c++) try { vt[t0].clips[c].disabled = true; } catch (e) {} }

    // 2. each card
    for (i = 0; i < P.cards.length; i++) {
        var cd = P.cards[i], L = cd.layer, t = idx(L);
        if (t >= vt.numTracks) throw new Error(P.nest + " has no track " + L);
        var clip = firstClip(vt[t]);
        if (!clip) throw new Error(P.nest + ": no clip on " + L + (L === "V9" ? " (make the V5 copy first)" : ""));
        var start, inF, end, single = cd.on_T == null && cd.off_T == null;
        if (cd.static) { start = P.v5_from; inF = BASE[L] + 310; end = P.end; }
        else if (single) { start = 0; inF = BASE.V6 + 240; end = P.end; }
        else if (cd.on_T == null) { start = 0; inF = BASE[L] + (614 - cd.off_T); end = cd.off_T + 2; }            // first card (V4)
        else if (L === "V6") { var s6 = cd.on_T - 150; start = Math.max(0, s6); inF = BASE.V6 + (start - s6); end = P.v6_end || P.end; }
        else { var s5 = cd.on_T - 250; start = Math.max(0, s5); inF = BASE[L] + (start - s5); end = cd.off_T + 2; } // middle (V5/V9), off fixed later
        try { clip.disabled = false; } catch (e) {}
        clip.move(T(start - F(clip.start))); clip = firstClip(vt[t]);
        clip.outPoint = T(inF + (end - start)); clip.inPoint = T(inF); clip = firstClip(vt[t]);
        clip.end = T(end); clip = firstClip(vt[t]);
        if (F(clip.start) !== start || F(clip.end) !== end || F(clip.inPoint) !== inF)
            throw new Error(L + " placement failed: " + F(clip.start) + "-" + F(clip.end) + " in " + F(clip.inPoint) + " (wanted " + start + "-" + end + " in " + inF + ")");
        var op = param(clip.components[0], "Opacity"), bl = comp(clip, /Impact_Blur|Gaussian/), am = bl ? param(bl, "Amount") : null;
        if (!op || !am) throw new Error(L + ": Opacity or blur Amount not found");
        op.setTimeVarying(false); op.setValue(100, true);
        am.setTimeVarying(false); am.setValue(0, true);
        if (!single && !cd.static) {
            if (cd.on_T == null) {                                   // V4 off
                op.setTimeVarying(true); key(op, clip, cd.off_T - 94, 100); key(op, clip, cd.off_T, 0);
                am.setTimeVarying(true); key(am, clip, cd.off_T - 94, 0); key(am, clip, cd.off_T, 5);
            } else if (L === "V6") {                                 // V6 on
                op.setTimeVarying(true); key(op, clip, cd.on_T - 62, 0); key(op, clip, cd.on_T + 72, 100);
                am.setTimeVarying(true); key(am, clip, cd.on_T - 32, 5); key(am, clip, cd.on_T + 72, 0);
            } else {                                                 // V5/V9 on (off is added by 35 after the paste)
                op.setTimeVarying(true); key(op, clip, cd.on_T - 51, 0); key(op, clip, cd.on_T + 53, 100);
                am.setTimeVarying(true); key(am, clip, cd.on_T - 51, 5); key(am, clip, cd.on_T + 53, 0);
            }
        }
        o.push(L + " q" + cd.quote + "." + cd.part + ": " + start + "-" + end + " (src +" + (inF - BASE[L]) + ")" +
               (cd.on_T != null ? " on@" + cd.on_T : "") + (cd.off_T != null ? " off@" + cd.off_T : ""));
    }
    return P.nest + ": " + o.join(" | ");
})();
