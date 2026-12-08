/* 24_sample_pieces.jsx — READ-ONLY. ARGS {from, to}: for every clip on V6–V10 starting in [from,to], samples each
   keyframed param at the clip's midpoint (what's actually rendered there) and reports clip enabled state. */
(function () {
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (var t = 5; t <= 9; t++) {
        var tr = seq.videoTracks[t], list = [];
        for (var c = 0; c < tr.clips.numItems; c++) { var cl = tr.clips[c]; if (F(cl.start) >= ARGS.from && F(cl.start) <= ARGS.to) list.push(cl); }
        list.sort(function (x, y) { return F(x.start) - F(y.start); });
        for (c = 0; c < list.length; c++) {
            var cl2 = list[c], mid = new Time(); mid.ticks = String(Number(cl2.inPoint.ticks) + Math.round((F(cl2.end) - F(cl2.start)) / 2) * tpf);
            var vals = [];
            for (var k = 0; k < cl2.components.numItems; k++) {
                var comp = cl2.components[k];
                for (var p = 0; p < comp.properties.numItems; p++) {
                    var prm = comp.properties[p];
                    if (!prm.isTimeVarying()) continue;
                    var v; try { v = prm.getValueAtTime(mid); } catch (e) { v = "err"; }
                    vals.push(comp.displayName.substr(0, 10) + "/" + prm.displayName.substr(0, 8) + "=" + (typeof v === "number" ? Math.round(v * 10) / 10 : v));
                }
            }
            o.push("V" + (t + 1) + " " + F(cl2.start) + "-" + F(cl2.end) + " in " + F(cl2.inPoint) + (cl2.disabled ? " DISABLED" : "") + ": " + vals.join("  "));
        }
    }
    return o.join("\n");
})();
