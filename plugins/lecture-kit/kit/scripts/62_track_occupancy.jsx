/* 62_track_occupancy.jsx — ARGS {seq, ranges:[[start,end],...]}  (read-only)
   For each video track: how many clips overlap any of the ranges (frames), and the track count / frame size.
   Used to find a free track for placing archival stills over the disabled V1 areas. */
(function () {
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase);
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    o.push("frame " + seq.frameSizeHorizontal + "x" + seq.frameSizeVertical + ", video tracks " + seq.videoTracks.numTracks);
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var tr = seq.videoTracks[t], hit = [], total = tr.clips.numItems;
        for (i = 0; i < total; i++) {
            var c = tr.clips[i], s = F(c.start), e = F(c.end);
            for (var r = 0; r < a.ranges.length; r++) if (s < a.ranges[r][1] && e > a.ranges[r][0]) { hit.push(s + "-" + e + " " + c.name.substr(0, 30) + (c.disabled ? " [off]" : "")); break; }
        }
        o.push("V" + (t + 1) + " '" + tr.name + "' clips " + total + ", overlapping " + hit.length + (hit.length ? ": " + hit.slice(0, (a.all ? 99 : 4)).join(" | ") : ""));
    }
    return o.join("\n");
})();
