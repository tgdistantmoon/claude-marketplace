/* 81_remove_audio_range.jsx — ARGS {seq, track (1-based audio track), from, to, name (optional substring), dryRun}
   Removes (timeline only, no ripple) every clip on that audio track lying fully inside [from, to]. Project items stay.
   Used before 68_place_music_bed when the editor's song is several clips (L1: 7 copies of "strong but fragile" on A3). */
(function () {
    var a = ARGS, s = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) s = app.project.sequences[i];
    if (!s) throw new Error("sequence not found: " + a.seq);
    var t = Number(s.timebase), tr = s.audioTracks[a.track - 1];
    function F(x) { return Math.round(Number(x.ticks) / t); }
    var hit = [];
    for (i = 0; i < tr.clips.numItems; i++) { var c = tr.clips[i], cs = F(c.start), ce = F(c.end);
        if (cs >= a.from && ce <= a.to && (!a.name || c.name.indexOf(a.name) >= 0)) hit.push(c); }
    for (i = hit.length - 1; i >= 0; i--) { o.push("A" + a.track + " " + F(hit[i].start) + "-" + F(hit[i].end) + " '" + hit[i].name + "'" + (a.dryRun ? " would be removed" : " removed")); if (!a.dryRun) hit[i].remove(false, false); }
    return "OK" + (a.dryRun ? " DRY RUN" : "") + "\n" + o.reverse().join("\n");
})();
