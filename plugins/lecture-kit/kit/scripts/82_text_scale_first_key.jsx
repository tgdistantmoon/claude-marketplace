/* 82_text_scale_first_key.jsx — ARGS {seq, track (0-based, L1 = 9), name:"text scaling", skipFrom (sample start; clips at or after are left),
   value:125, dryRun}. Sets the FIRST Transform Scale key (Scale / Scale Height) to `value` on every matching clip, keeping key times.
   L1 2026-12-08: every overlay's text-scaling layer had first key 100 (template: 125 -> 105 hold -> 125). Lists each clip's keys before. */
(function () {
    var a = ARGS, s = null, i, o = [], n = 0;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) s = app.project.sequences[i];
    if (!s) throw new Error("sequence not found");
    var t = Number(s.timebase), tr = s.videoTracks[a.track];
    function F(x) { return Math.round(Number(x.ticks) / t); }
    for (i = 0; i < tr.clips.numItems; i++) { var c = tr.clips[i], st = F(c.start);
        if (c.name.indexOf(a.name) < 0 || st >= a.skipFrom) continue;
        var sc = null;
        for (var k = 0; k < c.components.numItems; k++) { var cm = c.components[k]; if (cm.displayName !== "Transform") continue;
            for (var p = 0; p < cm.properties.numItems; p++) { var pr = cm.properties[p]; if (/^Scale( Height)?$/.test(pr.displayName) && pr.isTimeVarying()) { sc = pr; break; } }
            if (sc) break; }
        if (!sc) { o.push(st + " NO scale keys"); continue; }
        var ks = sc.getKeys(), vals = [];
        for (var q = 0; q < ks.length; q++) vals.push(Math.round(sc.getValueAtKey(ks[q]) * 100) / 100);
        var odd = (vals.length !== 4 || vals[1] !== 105 || vals[2] !== 105 || vals[3] !== 125) ? "  <- other keys differ" : "";
        if (vals[0] !== a.value) { n++; if (!a.dryRun) sc.setValueAtKey(ks[0], a.value, true); }
        o.push(st + "-" + F(c.end) + " [" + vals.join(", ") + "]" + (vals[0] !== a.value ? " first -> " + a.value : " ok") + odd);
    }
    return "OK" + (a.dryRun ? " DRY RUN" : "") + " (" + n + " to change)\n" + o.join("\n");
})();
