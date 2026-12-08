/* 05_probe_range.jsx — READ-ONLY: lists all clips (video + audio) from frame FROM onward, with effect order. */
(function () {
    var FROM = 1800;
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
    o.push("audio tracks: " + seq.audioTracks.numTracks + ", video tracks: " + seq.videoTracks.numTracks);
    function list(tracks, pfx, fx) {
        for (var t = 0; t < tracks.numTracks; t++) {
            var tr = tracks[t];
            for (var c = 0; c < tr.clips.numItems; c++) {
                var cl = tr.clips[c], s = Number(cl.start.ticks) / tpf, e = Number(cl.end.ticks) / tpf;
                if (e < FROM || (pfx === "A" && t === 0) || (pfx === "V" && t === 0)) continue;
                var line = pfx + (t + 1) + " '" + cl.name + "' f" + s + "-f" + e + " in f" + Number(cl.inPoint.ticks) / tpf;
                if (fx) { var n = []; for (var k = 0; k < cl.components.numItems; k++) n.push(cl.components[k].displayName); line += "  [" + n.join(" | ") + "]"; }
                o.push(line);
            }
        }
    }
    list(seq.videoTracks, "V", true);
    list(seq.audioTracks, "A", false);
    return o.join("\n");
})();
