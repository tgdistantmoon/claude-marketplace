/* 53_list_seq_lengths.jsx — READ-ONLY. ARGS {match:"regex"}: every sequence whose name matches, with its length in frames
   and its video tracks' clip names (to see what a plate nest contains). */
(function () {
    var re = new RegExp(ARGS.match), o = [];
    for (var i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i]; if (!re.test(s.name)) continue;
        var tpf = Number(s.timebase), names = [];
        for (var t = 0; t < s.videoTracks.numTracks; t++) for (var c = 0; c < s.videoTracks[t].clips.numItems; c++) names.push("V" + (t + 1) + ":" + s.videoTracks[t].clips[c].name);
        o.push(s.name + "\t" + Math.round(Number(s.end) / tpf) + "\t" + names.join(", "));
    }
    return o.join("\n");
})();
