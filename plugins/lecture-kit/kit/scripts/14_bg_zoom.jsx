/*
 * 14_bg_zoom.jsx
 * Moves the Background Plate zoom out of the overlay's own BG nest and onto the BG clip piece(s) in the timeline,
 * so the nest is static and the hold cuts are invisible.
 * ARGS: { nest: "Background Plate - L2 01", stackStart, bgTrack (6 = V7), dryRun }
 *   1. In the nest: finds the adjustment layer whose Transform is keyframed (the zoom), reads its settings,
 *      and makes it static at its end value (100).
 *   2. On every BG piece of the stack: adds a Transform effect at the top of the effect list, copies the nest
 *      Transform's static settings, and keys the scale so the visible zoom runs continuously:
 *      125 -> 100 over 1399 frames from the BG clip's start (the template's speed), then holds at 100.
 * Linear keys only (the original zoom is linear), so nothing is approximated.
 */
(function () {
    var a = ARGS, BGT = a.bgTrack || 6;
    app.enableQE();
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }

    // ---- 1. the zoom inside the nest
    var nest = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) nest = app.project.sequences[i];
    if (!nest) throw new Error("Nest not found: " + a.nest);
    var zClip = null, zComp = null, zIdx = -1, z0 = null, z1 = null, zDur = null;
    for (var t = 0; t < nest.videoTracks.numTracks && !zComp; t++) {
        var tr = nest.videoTracks[t];
        for (var c = 0; c < tr.clips.numItems && !zComp; c++) {
            var cl = tr.clips[c];
            for (var k = 2; k < cl.components.numItems; k++) {
                var comp = cl.components[k];
                if (comp.displayName !== "Transform") continue;
                for (var p = 0; p < comp.properties.numItems; p++) {
                    var prm = comp.properties[p];
                    if (/Scale/.test(prm.displayName) && prm.isTimeVarying()) {
                        var ks = prm.getKeys();
                        zClip = cl; zComp = comp; zIdx = p;
                        z0 = prm.getValueAtKey(ks[0]); z1 = prm.getValueAtKey(ks[ks.length - 1]);
                        zDur = F(ks[ks.length - 1]) - F(ks[0]);
                        o.push("Nest zoom: V" + (t + 1) + " '" + cl.name + "' Transform/" + prm.displayName + " " + z0 + " -> " + z1 + " over " + zDur + " f");
                        break;
                    }
                }
                if (zComp) break;
            }
        }
    }
    var settings = [];
    if (zComp) {
        for (p = 0; p < zComp.properties.numItems; p++) {
            var pr = zComp.properties[p], v = null;
            try { v = pr.isTimeVarying() ? null : pr.getValue(); } catch (e) {}
            settings.push({ name: pr.displayName, value: v });
        }
        o.push("Nest Transform settings: " + (function () { var s = []; for (var q = 0; q < settings.length; q++) s.push(settings[q].name + "=" + settings[q].value); return s.join(", "); })());
    } else {
        if (a.zoomFrom === undefined) throw new Error("No keyframed zoom found in " + a.nest + " (already moved?). Pass zoomFrom/zoomTo/zoomFrames to re-key the clip only.");
    }
    if (a.dryRun) return o.join("\n");

    var Z0 = zComp ? z0 : a.zoomFrom, Z1 = zComp ? z1 : a.zoomTo, ZD = zComp ? zDur : a.zoomFrames;
    if (zComp) {
        var zp = zComp.properties[zIdx];
        zp.setTimeVarying(false);
        zp.setValue(Z1, true);
        o.push("Nest zoom made static at " + Z1);
    }

    // ---- 2. BG pieces in the stack (contiguous run on the BG track starting near stackStart)
    var vt = seq.videoTracks[BGT], pieces = [];
    for (var i0 = 0; i0 < vt.clips.numItems; i0++) { var x0 = vt.clips[i0], s0 = F(x0.start);
        if (s0 >= a.stackStart && s0 <= a.stackStart + 400 && (!pieces.length || s0 < F(pieces[0].start))) pieces = [x0]; }
    var grow = pieces.length > 0;                      // follow by timeline position (list order isn't time order after pastes)
    while (grow) { grow = false; var e0 = F(pieces[pieces.length - 1].end);
        for (i0 = 0; i0 < vt.clips.numItems; i0++) if (F(vt.clips[i0].start) === e0) { pieces.push(vt.clips[i0]); grow = true; break; } }
    if (!pieces.length) throw new Error("No BG clip near frame " + a.stackStart);
    var bgStart = F(pieces[0].start);
    // constant speed for the WHOLE time on screen (user 2026-12-02): rate = (Z0-Z1)/ZD per frame, never ending below Z1.
    // Overlays up to ZD frames start at Z0 as in the template; longer ones start higher so they end exactly at Z1.
    var bgLen = F(pieces[pieces.length - 1].end) - bgStart, RATE = (Z0 - Z1) / ZD, START = Math.max(Z0, Z1 + RATE * bgLen);
    function zoomAt(f) { return START - RATE * (f - bgStart); }

    var qt = qe.project.getActiveSequence().getVideoTrackAt(BGT), fx = qe.project.getVideoEffectByName("Transform");
    for (i = 0; i < pieces.length; i++) {
        var ps = F(pieces[i].start), pe = F(pieces[i].end);
        // add Transform at the top of this piece's effects (QE inserts new effects at the top)
        var qi = null;
        for (var j = 0; j < qt.numItems; j++) { var it = qt.getItemAt(j); if (it.type !== "Empty" && Math.abs(Number(it.start.secs) * 254016000000 / tpf - ps) < 0.5) { qi = it; break; } }
        if (!qi) throw new Error("QE could not find BG piece at " + ps);
        var piece = null;
        for (j = 0; j < vt.clips.numItems; j++) if (F(vt.clips[j].start) === ps) piece = vt.clips[j];
        if (piece.components[2].displayName !== "Transform") {      // add only if this piece doesn't have the zoom Transform yet
            qi.addVideoEffect(fx);
            for (j = 0; j < vt.clips.numItems; j++) if (F(vt.clips[j].start) === ps) piece = vt.clips[j];
        } else {
            piece.components[2].properties[zIdx >= 0 ? zIdx : 3].setTimeVarying(false);   // re-key from scratch
        }
        var tf = piece.components[2];
        if (tf.displayName !== "Transform") throw new Error("Transform did not land at the top on piece " + ps + " (found " + tf.displayName + ")");
        for (p = 0; p < settings.length && p < tf.properties.numItems; p++)
            if (p !== zIdx && settings[p].value !== null && settings[p].value !== undefined) { try { tf.properties[p].setValue(settings[p].value, true); } catch (e) {} }
        // scale keys at the piece's ends (+ at the moment the zoom reaches its end value, if inside)
        for (var up = 0; up < tf.properties.numItems; up++) if (tf.properties[up].displayName === "Uniform Scale") tf.properties[up].setValue(true, true);   // never stretch the plate
        var sc = tf.properties[zIdx >= 0 ? zIdx : 3], pin = F(piece.inPoint), frames = [ps, pe];
        sc.setTimeVarying(true);
        for (var n = 0; n < frames.length; n++) {
            var kt = T(pin + frames[n] - ps);
            sc.addKey(kt); sc.setValueAtKey(kt, zoomAt(frames[n]), true);
        }
        o.push("BG piece " + ps + "-" + pe + ": zoom " + zoomAt(ps).toFixed(2) + " -> " + zoomAt(pe).toFixed(2));
    }
    return o.join("\n");
})();
