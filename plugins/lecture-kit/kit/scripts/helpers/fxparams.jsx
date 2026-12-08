// Read-only: list one effect's parameters (std DOM) on the first clip of a track. ARGS {track:11, match:"COLORISTA"}
(function () {
    var a = (typeof ARGS !== "undefined" && ARGS) ? ARGS : {}; var T = (a.track || 11) - 1, M = a.match || "COLORISTA";
    var tr = app.project.activeSequence.videoTracks[T], o = [];
    var c = tr.clips[0];
    for (var k = 0; k < c.components.numItems; k++) { var cp = c.components[k]; if (cp.matchName.indexOf(M) < 0) continue;
        o.push(cp.displayName + ": " + cp.properties.numItems + " params");
        for (var p = 0; p < cp.properties.numItems; p++) { var pr = cp.properties[p], v = ""; try { v = pr.getValue(); } catch (e) { v = "?"; }
            o.push("  " + p + " " + pr.displayName + " = " + v + (pr.isTimeVarying() ? " (keyed)" : "")); } }
    return o.join("\n");
})();
