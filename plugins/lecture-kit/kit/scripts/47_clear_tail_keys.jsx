/* 47_clear_tail_keys.jsx — ARGS {tracks:[8,9] (0-based), startFrame, fromSrc, dryRun}
   On the clip starting at startFrame on each track, deletes every effect keyframe at source frame >= fromSrc
   (e.g. out-transition keys a hold piece inherited from Replace With Clip, which show once the piece is lengthened).
   Safe only where the value just before fromSrc is flat: refuses if the property's value at fromSrc-1 differs from
   its value at the last key before fromSrc (i.e. something is still animating there). Values then hold flat. */
(function () {
    var a = ARGS, seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    for (var n = 0; n < a.tracks.length; n++) {
        var tr = seq.videoTracks[a.tracks[n]], cl = null;
        for (var i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.startFrame) cl = tr.clips[i];
        if (!cl) throw new Error("V" + (a.tracks[n] + 1) + ": no clip at " + a.startFrame);
        for (var c = 0; c < cl.components.numItems; c++) for (var p = 0; p < cl.components[c].properties.numItems; p++) {
            var pr = cl.components[c].properties[p], ks;
            try { if (!pr.isTimeVarying()) continue; ks = pr.getKeys(); } catch (e) { continue; }
            var late = [], before = null;
            for (var k = 0; k < ks.length; k++) { if (F(ks[k]) >= a.fromSrc) late.push(ks[k]); else before = ks[k]; }
            if (!late.length) continue;
            var label = "V" + (a.tracks[n] + 1) + " " + cl.components[c].displayName + "/" + pr.displayName;
            var vPrev = pr.getValueAtTime(T(a.fromSrc - 1)), vKey = before ? pr.getValueAtKey(before) : vPrev;
            if (Math.abs(vPrev - vKey) > 0.001) throw new Error(label + " still animating before " + a.fromSrc + " (" + vKey + " -> " + vPrev + ")");
            var gone = [];
            for (k = 0; k < late.length; k++) { gone.push(F(late[k])); if (!a.dryRun) pr.removeKey(late[k]); }
            var left = pr.getKeys(), lf = []; for (k = 0; k < left.length; k++) lf.push(F(left[k]));
            o.push(label + ": " + (a.dryRun ? "would remove " : "removed ") + gone.join(",") + "; holds " + vPrev + "; keys now " + lf.join(","));
        }
    }
    return o.join("\n") || "nothing to remove";
})();
