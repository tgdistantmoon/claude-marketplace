/* 42_nest_layer_copy.jsx — copy one layer's clip from a nest onto the same layer of other nests (Edit > Copy / Paste).
   ARGS {nest, layer:"V8", mode:"source"|"target", frame:0}
     source: opens `nest`, selects ONLY the first clip on `layer` (ready for Edit > Copy)
     target: opens `nest`, deselects everything, targets ONLY `layer`'s track, playhead at `frame` (ready for Edit > Paste,
             which overwrites the existing clip there). Returns the clip(s) now on that layer. */
(function () {
    var a = ARGS, seq = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + a.nest);
    app.project.openSequence(seq.sequenceID); seq = app.project.activeSequence;
    var tpf = Number(seq.timebase), vt = seq.videoTracks, t = Number(a.layer.substr(1)) - 1, tr = vt[t];
    function F(x) { return Math.round(Number(x.ticks) / tpf); }
    var sel = seq.getSelection(); for (i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    if (a.mode === "source") {
        var clip = null;
        for (i = 0; i < tr.clips.numItems; i++) if (!clip || Number(tr.clips[i].start.ticks) < Number(clip.start.ticks)) clip = tr.clips[i];
        if (!clip) throw new Error(a.layer + " is empty in " + a.nest);
        clip.setSelected(true, true);
        return "selected " + a.layer + " '" + clip.name + "' f" + F(clip.start) + "-f" + F(clip.end);
    }
    for (i = 0; i < vt.numTracks; i++) vt[i].setTargeted(i === t, true);
    for (i = 0; i < seq.audioTracks.numTracks; i++) seq.audioTracks[i].setTargeted(false, true);
    seq.setPlayerPosition(String((a.frame || 0) * tpf));
    var o = [];
    for (i = 0; i < tr.clips.numItems; i++) o.push("f" + F(tr.clips[i].start) + "-f" + F(tr.clips[i].end) + " in " + F(tr.clips[i].inPoint));
    return a.layer + " targeted, playhead " + (a.frame || 0) + "; clips: " + o.join(", ");
})();
