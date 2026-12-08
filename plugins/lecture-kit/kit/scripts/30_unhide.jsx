/* 30_unhide.jsx — ARGS {nest, layers:["V4",...]} re-enables the card layers that 28_prepare_card.jsx hid. */
(function () {
    var a = ARGS, seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) seq = app.project.sequences[i];
    for (i = 0; i < a.layers.length; i++) { var tt = seq.videoTracks[Number(a.layers[i].substr(1)) - 1];
        for (var m = 0; m < tt.clips.numItems; m++) tt.clips[m].disabled = false; }
    return "re-enabled " + a.layers.join(",");
})();
