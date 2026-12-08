// Read-only: list effects on clips of one video track and the API for toggling them. ARGS {track:11, max:3}
(function () {
    var a = (typeof ARGS !== "undefined" && ARGS) ? ARGS : {}; var T = (a.track || 11) - 1, MAX = a.max || 3;
    var s = app.project.activeSequence, o = [], tb = s.timebase;
    function F(t) { return Math.round(Number(t.ticks) / tb); }
    var tr = s.videoTracks[T]; o.push("V" + (T + 1) + " clips: " + tr.clips.numItems);
    var counts = {};
    for (var i = 0; i < tr.clips.numItems; i++) {
        var c = tr.clips[i], names = [];
        for (var k = 0; k < c.components.numItems; k++) { var cp = c.components[k]; names.push(cp.displayName + "<" + cp.matchName + ">"); counts[cp.displayName] = (counts[cp.displayName] || 0) + 1; }
        if (i < MAX) o.push("  '" + c.name + "' f" + F(c.start) + "-" + F(c.end) + ": " + names.join(", "));
    }
    var cs = []; for (var n in counts) cs.push(n + " x" + counts[n]); o.push("effect counts: " + cs.join("; "));
    if (tr.clips.numItems) {
        var c0 = tr.clips[0], comp = c0.components[c0.components.numItems - 1];
        try { o.push("Component methods: " + comp.reflect.methods.join(",")); } catch (e) {}
        try { o.push("Component props: " + comp.reflect.properties.join(",")); } catch (e) {}
        try {
            app.enableQE(); var qs = qe.project.getActiveSequence(), qt = qs.getVideoTrackAt(T), qi = null;
            for (var j = 0; j < qt.numItems; j++) { var it = qt.getItemAt(j); if (it && it.type == "Clip") { qi = it; break; } }
            if (qi) { o.push("QE item comps: " + qi.numComponents);
                var qc = qi.getComponentAt(qi.numComponents - 1);
                o.push("QE comp name: " + qc.name);
                o.push("QE comp methods: " + qc.reflect.methods.join(","));
                o.push("QE comp props: " + qc.reflect.properties.join(",")); }
        } catch (e) { o.push("QE err " + e); }
    }
    return o.join("\n");
})();
