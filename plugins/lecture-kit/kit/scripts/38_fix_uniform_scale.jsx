/* 38_fix_uniform_scale.jsx — ARGS {from, to}: on every BG clip piece on V7 starting in [from,to], turns the zoom
   Transform's "Uniform Scale" ON (so Scale Height scales the whole plate, no vertical stretching). Returns counts. */
(function () {
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), tr = seq.videoTracks[6], fixed = 0, ok = 0;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var i = 0; i < tr.clips.numItems; i++) {
        var c = tr.clips[i]; if (F(c.start) < ARGS.from || F(c.start) > ARGS.to) continue;
        for (var k = 0; k < c.components.numItems; k++) {
            var cmp = c.components[k]; if (cmp.displayName !== "Transform") continue;
            for (var p = 0; p < cmp.properties.numItems; p++) {
                var pr = cmp.properties[p]; if (pr.displayName !== "Uniform Scale") continue;
                if (pr.getValue() !== true) { pr.setValue(true, true); fixed++; } else ok++;
            }
            break;
        }
    }
    return "Uniform Scale turned on: " + fixed + ", already on: " + ok;
})();
