/*
 * 10_probe_easing.jsx — READ-ONLY
 * For each keyframed numeric param on the template stack (first clip on V6–V10),
 * samples the value at 25/50/75% between each pair of keys and compares it with
 * straight-line (linear) interpolation. Big differences = eased/bezier keys.
 */
(function () {
    var seq = app.project.activeSequence, o = [];
    for (var t = 5; t <= 9; t++) {
        var clip = seq.videoTracks[t].clips[0];
        for (var c = 0; c < clip.components.numItems; c++) {
            var comp = clip.components[c];
            for (var p = 0; p < comp.properties.numItems; p++) {
                var prm = comp.properties[p];
                if (!prm.isTimeVarying()) continue;
                var keys = prm.getKeys(); if (!keys || keys.length < 2) continue;
                var segs = [];
                for (var k = 0; k + 1 < keys.length; k++) {
                    var v0 = prm.getValueAtKey(keys[k]), v1 = prm.getValueAtKey(keys[k + 1]);
                    if (typeof v0 !== "number" || v0 === v1) continue;
                    var t0 = Number(keys[k].ticks), t1 = Number(keys[k + 1].ticks), d = [];
                    var fr = [0.25, 0.5, 0.75];
                    for (var f = 0; f < 3; f++) {
                        var tm = new Time(); tm.ticks = String(Math.round(t0 + (t1 - t0) * fr[f]));
                        var actual = prm.getValueAtTime(tm), lin = v0 + (v1 - v0) * fr[f];
                        d.push(Math.round((actual - lin) / (v1 - v0) * 100));
                    }
                    segs.push("k" + k + "->" + (k + 1) + " [" + v0 + "->" + v1 + "] dev% " + d.join("/"));
                }
                if (segs.length) o.push("V" + (t + 1) + " " + comp.displayName + " / " + prm.displayName + ":  " + segs.join("  |  "));
            }
        }
    }
    return o.join("\n");
})();
