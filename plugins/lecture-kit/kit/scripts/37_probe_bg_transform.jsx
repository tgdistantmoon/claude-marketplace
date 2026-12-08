/* 37_probe_bg_transform.jsx — READ-ONLY. For every BG clip piece on V7 between frames [from,to]: the Transform effect's
   Uniform Scale / Scale Height / Scale Width / Position / Anchor (value or keys), and the effect order. */
(function () {
    var a = ARGS, seq = app.project.activeSequence, tpf = Number(seq.timebase), tr = seq.videoTracks[a.bgTrack || 6], o = [];   // bgTrack 0-based: 6 = V7 (L2 build), 9 = V10 (L2 after the editor added tracks)
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    var list = [];
    for (var i = 0; i < tr.clips.numItems; i++) { var c = tr.clips[i]; if (F(c.start) >= a.from && F(c.start) <= a.to) list.push(c); }
    list.sort(function (x, y) { return F(x.start) - F(y.start); });
    for (i = 0; i < list.length; i++) {
        var cl = list[i], names = [], tf = null;
        for (var k = 0; k < cl.components.numItems; k++) { names.push(cl.components[k].displayName); if (cl.components[k].displayName === "Transform" && !tf) tf = cl.components[k]; }
        var line = F(cl.start) + "-" + F(cl.end) + " '" + cl.projectItem.name + "' [" + names.join("|") + "]";
        if (tf) {
            var parts = [];
            for (var p = 0; p < tf.properties.numItems; p++) {
                var pr = tf.properties[p], nm = pr.displayName;
                if (!/Uniform|Scale|Position|Anchor/.test(nm)) continue;
                var v;
                if (pr.isTimeVarying()) { var ks = pr.getKeys(), kv = []; for (var n = 0; ks && n < ks.length; n++) kv.push(Math.round(pr.getValueAtKey(ks[n]) * 100) / 100); v = "keys[" + kv.join(",") + "]"; }
                else { v = pr.getValue(); if (v instanceof Array) v = "[" + v.join(",") + "]"; }
                parts.push(nm + "=" + v);
            }
            line += "  " + parts.join("  ");
        } else line += "  NO TRANSFORM";
        o.push(line);
    }
    return o.join("\n");
})();
