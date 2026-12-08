/* 71_move_cut.jsx — ARGS {seq, moves:[{at, d, kind:"cut"|"start"|"end", note}], tracks:[4,5,6,7], marker:true, dryRun}
   Moves a V4 image edit by d frames on every listed video track, keeping the stack aligned. No keyframes are edited.
     cut   : the clip ending at `at` and the clip starting at `at` both move their shared edge to at+d.
     start : only the clip starting at `at` (a run's first image) moves its head to at+d.
     end   : only the clip ending at `at` (a run's last image) moves its tail to at+d.
   Shortens first, then lengthens, so clips never overlap. A track with no clip edge at `at` is skipped (reported).
   With marker:true, adds a green sequence marker at the new edge named "Music hit: <kind> <±d>" with `note` as comment.
   Used by the "Cut images on music hits" process (PROCESSES.md). */
(function () {
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), tracks = a.tracks || [4, 5, 6, 7];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var x = new Time(); x.ticks = String(Math.round(f * tpf)); return x; }
    function find(tr, which, f) { for (var k = 0; k < tr.clips.numItems; k++) { var c = tr.clips[k]; if (F(which === "end" ? c.end : c.start) === f) return c; } return null; }
    for (var m = 0; m < a.moves.length; m++) {
        var mv = a.moves[m], to = mv.at + mv.d, line = mv.at + " " + mv.kind + " " + (mv.d > 0 ? "+" : "") + mv.d + ":";
        for (var t = 0; t < tracks.length; t++) {
            var tr = seq.videoTracks[tracks[t] - 1];
            var A = (mv.kind !== "start") ? find(tr, "end", mv.at) : null;     // clip ending at the edge
            var B = (mv.kind !== "end") ? find(tr, "start", mv.at) : null;     // clip starting at the edge
            if (!A && !B) { line += " V" + tracks[t] + " none"; continue; }
            if (a.dryRun) { line += " V" + tracks[t] + (A ? " A" : "") + (B ? " B" : ""); continue; }
            if (mv.d > 0) { if (B) B.start = T(to); if (A) A.end = T(to); }          // shorten B first, then lengthen A
            else { if (A) A.end = T(to); if (B) B.start = T(to); }                   // shorten A first, then lengthen B
            line += " V" + tracks[t] + " ok";
        }
        if (a.marker && !a.dryRun) {
            var mk = seq.markers.createMarker(to * tpf / 254016000000);
            mk.name = "Music hit: " + mv.kind + " " + (mv.d > 0 ? "+" : "") + mv.d; mk.comments = mv.note || ""; try { mk.setColorByIndex(1); } catch (e) {}
        }
        o.push(line);
    }
    return o.join("\n");
})();
