/* 20_select_at.jsx — ARGS {startFrame, playhead, firstTrack:5, lastTrack:9}
   Selects ONLY the clips on V6–V10 that start at startFrame, puts the playhead at `playhead`, targets V6 only. */
(function () {
    var a = ARGS, FIRST = a.firstTrack || 5, LAST = a.lastTrack || 9;
    var seq = app.project.activeSequence, vt = seq.videoTracks, tpf = Number(seq.timebase), n = 0;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    var sel = seq.getSelection();
    for (var i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    for (var t = FIRST; t <= LAST; t++)
        for (var c = 0; c < vt[t].clips.numItems; c++) if (F(vt[t].clips[c].start) === a.startFrame) { vt[t].clips[c].setSelected(true, true); n++; }
    if (n !== LAST - FIRST + 1) throw new Error("expected " + (LAST - FIRST + 1) + " clips at " + a.startFrame + ", found " + n);
    if (a.playhead !== undefined) {
        // the paste target must be empty on V6–V10
        for (t = FIRST; t <= LAST; t++) for (c = 0; c < vt[t].clips.numItems; c++) {
            var x = vt[t].clips[c]; if (F(x.start) < a.playhead + (a.need || 900) && F(x.end) > a.playhead) throw new Error("paste area not empty on V" + (t + 1));
        }
        seq.setPlayerPosition(String(a.playhead * tpf));
        for (t = 0; t < vt.numTracks; t++) vt[t].setTargeted(t === FIRST, true);
        for (t = 0; t < seq.audioTracks.numTracks; t++) seq.audioTracks[t].setTargeted(false, true);
    }
    return "selected " + n + " clips at " + a.startFrame;
})();
