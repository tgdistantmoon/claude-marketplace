/* 44_markers_detail.jsx — READ-ONLY. ARGS {seq}
   Every sequence marker of `seq` with its frame, duration, name and comment, plus the overlay clips (tracks above V5)
   under it: track, name, start-end, in point. Returns JSON text. */
(function () {
    var a = ARGS, seq = null, i, t, c;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase);
    function F(x) { return Math.round(Number(x.ticks) / tpf); }
    function q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, "\\n") + '"'; }
    var ms = seq.markers, m = ms.getFirstMarker(), out = [];
    while (m) {
        var s = F(m.start), e = F(m.end), clips = [];
        for (t = 5; t < seq.videoTracks.numTracks; t++) {
            var tr = seq.videoTracks[t];
            for (c = 0; c < tr.clips.numItems; c++) {
                var cl = tr.clips[c], cs = F(cl.start), ce = F(cl.end);
                if (cs <= Math.max(s, e) && ce >= s)
                    clips.push('{"track":' + (t + 1) + ',"name":' + q(cl.name) + ',"start":' + cs + ',"end":' + ce + ',"in":' + F(cl.inPoint) + '}');
            }
        }
        out.push('{"frame":' + s + ',"end":' + e + ',"name":' + q(m.name) + ',"comment":' + q(m.comments) +
                 ',"type":' + q(m.type) + ',"clips":[' + clips.join(",") + ']}');
        m = ms.getNextMarker(m);
    }
    return "[" + out.join(",\n") + "]";
})();
