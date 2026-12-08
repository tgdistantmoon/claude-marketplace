/*
 * 27_setup_cards.jsx
 * ARGS: one entry of quotes/L2_cards.json "plan": { nest, cards:[{layer:"V4"|"V6"|"V5", quote, from, to, fade_out_end, fade_in_end}] }
 * Inside the text nest:
 *   - leftover layers (V2, V3, V7, and V5/V6 when unused) are disabled, not deleted
 *   - each card clip is positioned/trimmed to cover [from, to] (moves only within its own otherwise-empty track)
 *   - old Opacity / blur keys are removed; single cards are simply on (Opacity 100, blur 0)
 *   - cross-fades use the template's linear shape:
 *       outgoing: Opacity 100->0 and blur Amount 0->5 over [E-131, E-37]
 *       incoming: Opacity 0->100 over [E-134, E], blur Amount 5->0 over [E-104, E]
 * Never touches the template nest (Text - L1 16).
 */
(function () {
    var P = ARGS;
    if (/L1 16$/.test(P.nest)) throw new Error("refusing to edit the template nest");
    var seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === P.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + P.nest);
    var tpf = Number(seq.timebase), vt = seq.videoTracks, o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function idx(layer) { return Number(layer.substr(1)) - 1; }
    function firstClip(t) { var best = null; for (var c = 0; c < vt[t].clips.numItems; c++) if (!best || F(vt[t].clips[c].start) < F(best.start)) best = vt[t].clips[c]; return best; }
    function comp(clip, re) { for (var k = 0; k < clip.components.numItems; k++) if (re.test(clip.components[k].matchName)) return clip.components[k]; return null; }
    function param(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    function keyAt(prm, clip, nestFrame, value) { var kt = T(F(clip.inPoint) + nestFrame - F(clip.start)); prm.addKey(kt); prm.setValueAtKey(kt, value, true); }

    var used = {};
    for (i = 0; i < P.cards.length; i++) used[P.cards[i].layer] = true;

    // 1. disable leftovers
    var leftovers = ["V2", "V3", "V7", "V5", "V6", "V4"];
    for (i = 0; i < leftovers.length; i++) {
        if (used[leftovers[i]]) continue;
        var tr = vt[idx(leftovers[i])];
        for (var c = 0; c < tr.clips.numItems; c++) { try { tr.clips[c].disabled = true; } catch (e) { o.push("could not disable " + leftovers[i] + ": " + e); } }
    }
    o.push("disabled leftovers: " + leftovers.join(",").replace(/V[0-9]+/g, function (m) { return used[m] ? "" : m; }).replace(/,+/g, ",").replace(/^,|,$/g, ""));

    // 2. cards. Card layers carry animated MASKS (invisible to scripts), measured from the template:
    //   V4 (card A): fully on from clip-time 0 to 520, mask wipes it OFF 520-~640  -> slip so the wipe-off starts at E-131
    //   V6 (card B): mask wipes it ON ~150-222, then fully on                     -> clip starts at E-222 (as in the template)
    //   V6 as a single card: slipped +240 so it is fully on from nest 0
    //   V5 (card C, L2 21 only): slipped +310 into its fully-visible window (verify by rendering)
    // Base in-points come from the template nest (Text - L1 16) so re-runs are idempotent.
    var tpl = null;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === "Text - L1 16") tpl = app.project.sequences[i];
    function baseIn(t) { var b = null, tr0 = tpl.videoTracks[t]; for (var c0 = 0; c0 < tr0.clips.numItems; c0++) if (!b || Number(tr0.clips[c0].start.ticks) < Number(b.start.ticks)) b = tr0.clips[c0]; return F(b.inPoint); }
    var single = P.cards.length === 1;
    for (i = 0; i < P.cards.length; i++) {
        var cd = P.cards[i], t = idx(cd.layer), clip = firstClip(t);
        if (!clip) throw new Error("no clip on " + cd.layer + " in " + P.nest);
        try { clip.disabled = false; } catch (e) {}
        var b0 = baseIn(t), wantStart, wantIn;
        if (cd.fade_in_end != null) {                       // incoming card: template alignment start = E-222
            wantStart = Math.max(0, cd.fade_in_end - 222); wantIn = b0 + (wantStart - (cd.fade_in_end - 222));
        } else if (cd.fade_out_end != null) {               // outgoing card: wipe-off (clip-time 520) at E-131
            wantStart = cd.from; wantIn = b0 + (651 - cd.fade_out_end) + wantStart;
        } else if (cd.layer === "V5") { wantStart = cd.from; wantIn = b0 + 310;
        } else { wantStart = cd.from; wantIn = b0 + 240; }   // single card on V6: past its wipe-on
        var len = cd.to - wantStart;
        // move within this layer's own (otherwise empty) track, then set source range, then end
        clip.move(T(wantStart - F(clip.start))); clip = firstClip(t);
        clip.outPoint = T(wantIn + len); clip.inPoint = T(wantIn); clip = firstClip(t);
        clip.end = T(cd.to); clip = firstClip(t);
        if (F(clip.start) !== wantStart || F(clip.end) !== cd.to || F(clip.inPoint) !== wantIn)
            throw new Error(cd.layer + " placement failed: " + F(clip.start) + "-" + F(clip.end) + " in " + F(clip.inPoint) + " (wanted " + wantStart + "-" + cd.to + " in " + wantIn + ")");
        var op = param(clip.components[0], "Opacity"), bl = comp(clip, /Impact_Blur|Gaussian/), am = bl ? param(bl, "Amount") : null;
        if (!op || !am) throw new Error(cd.layer + ": Opacity or blur Amount not found");
        op.setTimeVarying(false); op.setValue(100, true);
        am.setTimeVarying(false); am.setValue(0, true);
        var E;
        if (cd.fade_out_end != null) {
            E = cd.fade_out_end;
            op.setTimeVarying(true); keyAt(op, clip, E - 131, 100); keyAt(op, clip, E - 37, 0);
            am.setTimeVarying(true); keyAt(am, clip, E - 131, 0); keyAt(am, clip, E - 37, 5);
        }
        if (cd.fade_in_end != null) {
            E = cd.fade_in_end;
            op.setTimeVarying(true); keyAt(op, clip, Math.max(wantStart, E - 134), 0); keyAt(op, clip, E, 100);
            am.setTimeVarying(true); keyAt(am, clip, Math.max(wantStart, E - 104), 5); keyAt(am, clip, E, 0);
        }
        o.push(cd.layer + " q" + cd.quote + ": " + F(clip.start) + "-" + F(clip.end) + " (src +" + (F(clip.inPoint) - b0) + ")" +
               (cd.fade_out_end != null ? ", out by " + (cd.fade_out_end - 37) : "") + (cd.fade_in_end != null ? ", fully in at " + cd.fade_in_end : ""));
    }
    return P.nest + ": " + o.join(" | ");
})();
