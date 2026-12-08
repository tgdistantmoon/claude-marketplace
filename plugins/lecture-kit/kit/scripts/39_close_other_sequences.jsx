/* 39_close_other_sequences.jsx — ARGS {keep}: closes every open sequence tab except `keep`, then makes `keep` active. */
(function () {
    app.enableQE();
    var keep = null, closed = [], i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === ARGS.keep) keep = app.project.sequences[i];
    if (!keep) throw new Error("sequence not found: " + ARGS.keep);
    for (i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i];
        if (s.sequenceID === keep.sequenceID) continue;
        var done = false;
        try { if (typeof s.close === "function") { s.close(); done = true; } } catch (e) {}
        if (!done) {                                    // fallback: make it active, then close it via QE
            try { app.project.openSequence(s.sequenceID); var q = qe.project.getActiveSequence(); if (q) { q.close(); done = true; } } catch (e) {}
        }
        if (done) closed.push(s.name);
    }
    app.project.openSequence(keep.sequenceID);
    return "processed " + closed.length + " sequences; active: " + app.project.activeSequence.name;
})();
