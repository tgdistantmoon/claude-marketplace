/* 74_select_range.jsx — ARGS {seq, tracks:[0-based], from, to, playhead}
   Selects ONLY the clips on those tracks that lie inside [from, to], puts the playhead at `playhead`, targets the
   lowest listed track only (audio untargeted). Ready for Edit > Copy / Paste (the earliest clip lands at the playhead). */
(function () {
    var a = ARGS, s = null, i, t, k, n = 0, first = 1e9;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) s = app.project.sequences[i];
    if (!s) throw new Error("seq"); app.project.openSequence(s.sequenceID); s = app.project.activeSequence;
    var tb = Number(s.timebase); function F(x) { return Math.round(Number(x.ticks) / tb); }
    var sel = s.getSelection(); for (i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    for (t = 0; t < a.tracks.length; t++) { var tr = s.videoTracks[a.tracks[t]];
        for (k = 0; k < tr.clips.numItems; k++) { var c = tr.clips[k]; if (F(c.start) >= a.from && F(c.end) <= a.to) { c.setSelected(true, true); n++; first = Math.min(first, F(c.start)); } } }
    var low = Math.min.apply(null, a.tracks);
    for (t = 0; t < s.videoTracks.numTracks; t++) s.videoTracks[t].setTargeted(t === low, true);
    for (t = 0; t < s.audioTracks.numTracks; t++) s.audioTracks[t].setTargeted(false, true);
    s.setPlayerPosition(String(a.playhead * tb));
    return "selected " + n + " clips, earliest " + first + ", playhead " + a.playhead + ", V" + (low + 1) + " targeted";
})();
