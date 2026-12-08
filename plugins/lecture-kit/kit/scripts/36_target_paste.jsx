/* 36_target_paste.jsx — ARGS {nest, layer, track, frame}: in nest, selects ONLY the clip on `layer`, targets only video
   track `track` (0-based), playhead at `frame`. For copying a layer's clip onto another track with Edit>Copy/Paste. */
(function () {
    var a = ARGS, seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) seq = app.project.sequences[i];
    app.project.openSequence(seq.sequenceID); seq = app.project.activeSequence;
    var tpf = Number(seq.timebase), vt = seq.videoTracks, src = vt[Number(a.layer.substr(1)) - 1], clip = null;
    for (i = 0; i < src.clips.numItems; i++) if (!clip || Number(src.clips[i].start.ticks) < Number(clip.start.ticks)) clip = src.clips[i];
    if (vt[a.track].clips.numItems) throw new Error("target track V" + (a.track + 1) + " is not empty");
    var sel = seq.getSelection(); for (i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    clip.disabled = false; clip.setSelected(true, true);
    for (i = 0; i < vt.numTracks; i++) vt[i].setTargeted(i === a.track, true);
    for (i = 0; i < seq.audioTracks.numTracks; i++) seq.audioTracks[i].setTargeted(false, true);
    seq.setPlayerPosition(String(a.frame * tpf));
    return "ready: " + a.layer + " -> V" + (a.track + 1) + " at " + a.frame;
})();
