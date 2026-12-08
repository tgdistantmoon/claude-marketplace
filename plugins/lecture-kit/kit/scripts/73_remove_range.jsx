/* 73_remove_range.jsx — ARGS {seq, tracks:[0-based], from, to, name (optional: only clips whose name contains it), dryRun}
   Removes (timeline only, no ripple) every clip on those video tracks that lies fully inside [from, to].
   Project items/nests stay in the bin. Dry run first. */
(function () {
    var a = ARGS, s = null, o = [], i, t, k;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) s = app.project.sequences[i];
    if (!s) throw new Error("seq"); var tb = Number(s.timebase); function F(x) { return Math.round(Number(x.ticks) / tb); }
    for (t = 0; t < a.tracks.length; t++) { var tr = s.videoTracks[a.tracks[t]], hit = [];
        for (k = 0; k < tr.clips.numItems; k++) { var c = tr.clips[k]; if (F(c.start) >= a.from && F(c.end) <= a.to && (!a.name || c.name.indexOf(a.name) >= 0)) hit.push(c); }
        for (k = 0; k < hit.length; k++) { o.push("V" + (a.tracks[t] + 1) + " " + F(hit[k].start) + "-" + F(hit[k].end) + " '" + hit[k].name + "'" + (a.dryRun ? " (dry run)" : " removed")); if (!a.dryRun) hit[k].remove(false, false); } }
    return o.join("\n");
})();
