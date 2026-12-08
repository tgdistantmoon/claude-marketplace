/* 33_set_enabled.jsx — ARGS {nest, layer, enabled}: enable/disable every clip on one track of a nest (never the template). */
(function () {
    // "Text - L1 16" is the SAMPLE OVERLAY in the L2/L3 projects (never touch it); in the L1 project it is a real overlay.
    if (/L1 16$/.test(ARGS.nest) && !/_L0?1_/.test(app.project.name)) throw new Error("refusing to touch the template");
    var seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === ARGS.nest) seq = app.project.sequences[i];
    var tr = seq.videoTracks[Number(ARGS.layer.substr(1)) - 1];
    for (i = 0; i < tr.clips.numItems; i++) tr.clips[i].disabled = !ARGS.enabled;
    return ARGS.layer + (ARGS.enabled ? " enabled" : " disabled");
})();
