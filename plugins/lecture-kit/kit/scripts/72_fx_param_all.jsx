// Set one effect parameter on every clip of a video track (e.g. Colorista Strength 0 = effect off, reversible).
// ARGS {track:11, match:"COLORISTA", param:"Colorista Strength", value:0, dryRun:true}
(function () {
    var a = (typeof ARGS !== "undefined" && ARGS) ? ARGS : {};
    var s = app.project.activeSequence, tb = s.timebase, T = a.track - 1, o = [], n = 0, skip = 0;
    function F(t) { return Math.round(Number(t.ticks) / tb); }
    var tr = s.videoTracks[T];
    for (var i = 0; i < tr.clips.numItems; i++) {
        var c = tr.clips[i], hit = false;
        for (var k = 0; k < c.components.numItems; k++) {
            var cp = c.components[k]; if (cp.matchName.indexOf(a.match) < 0) continue;
            for (var p = 0; p < cp.properties.numItems; p++) {
                var pr = cp.properties[p]; if (pr.displayName != a.param) continue; hit = true;
                var keyed = pr.isTimeVarying(), old = pr.getValue();
                if (keyed) { skip++; o.push("SKIP keyed '" + c.name + "' f" + F(c.start)); continue; }
                if (!a.dryRun) pr.setValue(a.value, true);
                n++; o.push("'" + c.name + "' f" + F(c.start) + "-" + F(c.end) + " " + old + (a.dryRun ? " (dry run)" : " -> " + pr.getValue()));
            }
        }
        if (!hit) o.push("no " + a.match + " on '" + c.name + "' f" + F(c.start));
    }
    o.unshift((a.dryRun ? "DRY RUN " : "") + "V" + a.track + ": " + n + " set, " + skip + " keyed skipped");
    return o.join("\n");
})();
