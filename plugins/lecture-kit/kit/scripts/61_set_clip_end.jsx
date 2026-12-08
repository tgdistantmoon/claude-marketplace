/* 61_set_clip_end.jsx — ARGS {seq, track:"V5", start:frame, end:frame, dryRun}
   Moves the END of the one clip on `track` of `seq` that starts at `start` (a nest or the lecture). For GRAPHIC
   (text) clips only — they have no media limit. Never use it on video hold pieces (lengthening past the clean range
   shows the next shot: razor and slip instead, script 48). Refuses if the new end would overlap the next clip. */
(function () {
    var a = ARGS, seq = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), tr = seq.videoTracks[Number(a.track.substr(1)) - 1], c = null, next = null;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (i = 0; i < tr.clips.numItems; i++) { var x = tr.clips[i]; if (F(x.start) === a.start) c = x; }
    if (!c) throw new Error(a.track + ": no clip starting at " + a.start);
    for (i = 0; i < tr.clips.numItems; i++) { var y = tr.clips[i]; if (F(y.start) > a.start && (!next || F(y.start) < F(next.start))) next = y; }
    if (next && a.end > F(next.start)) throw new Error("new end " + a.end + " overlaps the next clip at " + F(next.start));
    if (!/Graphic/.test(c.name)) throw new Error("not a graphic clip: " + c.name);
    var old = F(c.end);
    if (!a.dryRun) { var t = new Time(); t.ticks = String(Math.round(a.end * tpf)); c.end = t; }
    return a.seq + " " + a.track + " '" + c.name + "' " + a.start + "-" + old + (a.dryRun ? " (dry run) -> " : " -> ") + a.start + "-" + F(c.end);
})();
