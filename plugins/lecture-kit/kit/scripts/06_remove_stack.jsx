/*
 * 06_remove_stack.jsx
 * Removes an overlay stack starting in [FROM_FRAME, TO_FRAME]:
 *   - clips on V6–V10 whose start falls in that range
 *   - audio clips on audio tracks above A2 in that range (nest audio created by script placement)
 * Never touches V1–V5 or A1–A2. Also reports QE sequence methods (for track removal).
 */
(function () {
    var A = (typeof ARGS !== "undefined" && ARGS) || {};
    var FROM_FRAME = A.from, TO_FRAME = A.to, FIRST_V = 5, LAST_V = 9, KEEP_A = 2;
    if (FROM_FRAME === undefined || TO_FRAME === undefined) throw new Error("ARGS {from, to} required");
    app.enableQE();
    var seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
    function inRange(c) { var s = Number(c.start.ticks) / tpf; return s >= FROM_FRAME && s <= TO_FRAME; }
    for (var t = FIRST_V; t <= LAST_V; t++) {
        var tr = seq.videoTracks[t];
        for (var c = tr.clips.numItems - 1; c >= 0; c--) if (inRange(tr.clips[c])) { o.push("removed V" + (t + 1) + " " + tr.clips[c].name); tr.clips[c].remove(0, 0); }
    }
    for (t = KEEP_A; t < seq.audioTracks.numTracks; t++) {
        tr = seq.audioTracks[t];
        for (c = tr.clips.numItems - 1; c >= 0; c--) if (inRange(tr.clips[c])) { o.push("removed A" + (t + 1) + " " + tr.clips[c].name); tr.clips[c].remove(0, 0); }
    }
    var q = qe.project.getActiveSequence();
    for (t = seq.audioTracks.numTracks - 1; t >= KEEP_A; t--)
        if (seq.audioTracks[t].clips.numItems === 0) { q.removeAudioTrack(t); o.push("removed empty audio track A" + (t + 1)); }
    o.push("audio tracks now: " + seq.audioTracks.numTracks);
    return o.join("\n");
})();
