/*
 * 03_verify_overlay.jsx  —  READ-ONLY
 * ARGS: { templateFrame, newFrame, firstTrack (5), lastTrack (9) }
 * Compares an overlay stack (all clips on V6–V10 between newFrame and the stack's end, including
 * pieces created by 11_retime_hold) with the template stack at templateFrame:
 *   - which nest each layer uses
 *   - every keyframe's TIMELINE frame: in keys measured from the stack start, out keys from the stack end
 * Writes inspection/03_verify_result.txt and returns the report.
 */
(function () {
    var a = ARGS, FIRST = a.firstTrack || 5, LAST = a.lastTrack || 9;
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), vt = seq.videoTracks;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }

    // contiguous run of clips on a track starting at (or just after) frame f0
    function run(tr, f0, maxLead) {
        var clips = [], i, c, first = null;
        for (i = 0; i < tr.clips.numItems; i++) { c = tr.clips[i]; if (F(c.start) >= f0 && F(c.start) <= f0 + maxLead) { first = i; break; } }
        if (first === null) return clips;
        clips.push(tr.clips[first]);
        var more = true;                       // follow by timeline position (the clip list isn't always in time order)
        while (more) {
            more = false; var e = F(clips[clips.length - 1].end);
            for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === e) { clips.push(tr.clips[i]); more = true; break; }
        }
        return clips;
    }
    function stack(f0) {
        var s = { start: Infinity, end: 0, tracks: [] };
        for (var t = FIRST; t <= LAST; t++) {
            var r = run(vt[t], f0, 400); s.tracks.push(r);
            if (r.length) { s.start = Math.min(s.start, F(r[0].start)); s.end = Math.max(s.end, F(r[r.length - 1].end)); }
        }
        return s;
    }
    // map "Effect / Param" -> list of timeline key frames (deduped across pieces)
    function keys(clips, st) {
        var m = {};
        for (var n = 0; n < clips.length; n++) {
            var cl = clips[n], cs = F(cl.start), ci = F(cl.inPoint), ce = F(cl.end);
            for (var c = 0; c < cl.components.numItems; c++) {
                var comp = cl.components[c];
                for (var p = 0; p < comp.properties.numItems; p++) {
                    var prm = comp.properties[p]; if (!prm.isTimeVarying()) continue;
                    var name = comp.displayName + " / " + prm.displayName, ks = prm.getKeys(); if (!m[name]) m[name] = [];
                    for (var k = 0; ks && k < ks.length; k++) {
                        var f = cs + F(ks[k]) - ci;
                        if (f < cs || f > ce) continue;                 // key lies in a trimmed-away part of this piece
                        if (("," + m[name].join(",") + ",").indexOf("," + f + ",") < 0) m[name].push(f);
                    }
                }
            }
        }
        // label by order: first half of the keys are "in" keys (from stack start), the rest "out" keys (from stack end)
        for (var nm in m) {
            var fs = m[nm].sort(function (x, y) { return x - y; }), lab = [];
            for (var i = 0; i < fs.length; i++) lab.push(i < fs.length / 2 ? "S+" + (fs[i] - st.start) : "E-" + (st.end - fs[i]));
            m[nm] = lab;
        }
        return m;
    }

    var A = stack(a.templateFrame), B = stack(a.newFrame), lines = [], bad = 0;
    lines.push("Template: frames " + A.start + "-" + A.end + " (" + (A.end - A.start) + " f)");
    lines.push("New:      frames " + B.start + "-" + B.end + " (" + (B.end - B.start) + " f, hold change " + ((B.end - B.start) - (A.end - A.start)) + " f)");
    for (var i = 0; i < A.tracks.length; i++) {
        var ta = A.tracks[i], tb = B.tracks[i];
        if (!tb.length) { bad++; lines.push("V" + (FIRST + i + 1) + ": MISSING in new stack"); continue; }
        var names = []; for (var n = 0; n < tb.length; n++) names.push(tb[n].projectItem.name);
        lines.push("V" + (FIRST + i + 1) + ": template '" + ta[0].projectItem.name + "'  new '" + names.join("' + '") + "'");
        var ka = keys(ta, A), kb = keys(tb, B);
        for (var key in ka) {
            var sa = ka[key].join(" "), sb = (kb[key] || []).join(" "), ok = sa === sb; if (!ok) bad++;
            lines.push("    " + (ok ? "OK  " : "DIFF") + "  " + key + ":  template [" + sa + "]  new [" + sb + "]");
        }
    }
    lines.push(bad ? bad + " problem(s)." : "All layers and keyframes match.");
    var f = new File(new File($.fileName).parent.parent.fsName + "/inspection/03_verify_result.txt");
    f.encoding = "UTF-8"; f.lineFeed = "Unix"; f.open("w"); f.write(lines.join("\n") + "\n"); f.close();
    return lines.join("\n");
})();
