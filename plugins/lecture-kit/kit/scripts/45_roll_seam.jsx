/* 45_roll_seam.jsx — ARGS {tracks:[8,9] (0-based: 8 = V9), seam, newSeam, dryRun}
   Rolls the cut between two touching pieces on each track from `seam` to `newSeam` (later or earlier):
     right piece: head trimmed so it starts at newSeam, end unchanged, in point moved by the same amount
                  (its keyframes stay on the same content, so the out transition doesn't move)
     left piece:  end moved to newSeam (needs source content there: check the nest first)
   Checks each piece afterwards and reports their effect keyframe times (source frames) before/after. */
(function () {
    var a = ARGS, seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [], d = a.newSeam - a.seam;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    function at(tr, test) { for (var i = 0; i < tr.clips.numItems; i++) if (test(tr.clips[i])) return tr.clips[i]; return null; }
    function keys(cl) {
        var s = [];
        for (var c = 0; c < cl.components.numItems; c++) for (var p = 0; p < cl.components[c].properties.numItems; p++) {
            var pr = cl.components[c].properties[p];
            try { if (pr.isTimeVarying()) { var k = pr.getKeys(); for (var j = 0; j < k.length; j++) s.push(F(k[j])); } } catch (e) {}
        }
        return s.join(",");
    }
    for (var n = 0; n < a.tracks.length; n++) {
        var tr = seq.videoTracks[a.tracks[n]], name = "V" + (a.tracks[n] + 1);
        var L = at(tr, function (x) { return F(x.end) === a.seam; }), R = at(tr, function (x) { return F(x.start) === a.seam; });
        if (!L || !R) throw new Error(name + ": no pieces touching at " + a.seam);
        if (d > 0 && F(R.end) - a.newSeam < 2) throw new Error(name + ": right piece too short");
        if (d < 0 && a.newSeam - F(L.start) < 2) throw new Error(name + ": left piece too short");
        var rEnd = F(R.end), rIn = F(R.inPoint), lStart = F(L.start), lIn = F(L.inPoint), kR = keys(R), kL = keys(L);
        o.push(name + " before: L '" + L.name + "' " + lStart + "-" + a.seam + " in " + lIn + " | R '" + R.name + "' " + a.seam + "-" + rEnd + " in " + rIn + " keys(src) " + kR);
        if (a.dryRun) continue;
        if (d > 0) {                                    // shorten R first, then L can grow into the space
            R.start = T(a.newSeam);
            R = at(tr, function (x) { return F(x.end) === rEnd && F(x.start) >= a.seam; });
            if (F(R.inPoint) !== rIn + d) { R.outPoint = T(rIn + d + (rEnd - a.newSeam)); R.inPoint = T(rIn + d); }
            L.end = T(a.newSeam);
        } else {
            L.end = T(a.newSeam);
            R.start = T(a.newSeam);
            R = at(tr, function (x) { return F(x.end) === rEnd; });
            if (F(R.inPoint) !== rIn + d) { R.inPoint = T(rIn + d); R.outPoint = T(rIn + d + (rEnd - a.newSeam)); }
        }
        L = at(tr, function (x) { return F(x.start) === lStart; }); R = at(tr, function (x) { return F(x.end) === rEnd; });
        var ok = L && R && F(L.end) === a.newSeam && F(L.inPoint) === lIn && F(R.start) === a.newSeam && F(R.inPoint) === rIn + d
                 && keys(R) === kR && keys(L) === kL;
        o.push(name + (ok ? " OK   " : " FAIL ") + "after: L " + F(L.start) + "-" + F(L.end) + " in " + F(L.inPoint) +
               " | R " + F(R.start) + "-" + F(R.end) + " in " + F(R.inPoint) + " keys(src) " + keys(R));
        if (!ok) throw new Error(o.join("\n"));
    }
    return o.join("\n");
})();
