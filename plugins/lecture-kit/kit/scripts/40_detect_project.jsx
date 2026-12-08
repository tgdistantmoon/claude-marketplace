/*
 * 40_detect_project.jsx — READ-ONLY. Describes the active lecture sequence for setup/new_lecture.py:
 *   sequence name, frame rate, frame size, end of the edit on V1,
 *   and the SAMPLE OVERLAY = the last group of clips on the tracks above V1 (each track's last clip, starting within
 *   400 frames of each other), with each layer's track, start/end, in point and source name.
 * Returns JSON text.
 */
(function () {
    var seq = app.project.activeSequence;
    if (!seq) throw new Error("No active sequence: open the lecture timeline first.");
    var tpf = Number(seq.timebase), TPS = 254016000000;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }
    var vt = seq.videoTracks, v1End = 0, lasts = [];
    for (var c = 0; c < vt[0].clips.numItems; c++) v1End = Math.max(v1End, F(vt[0].clips[c].end));
    for (var t = 1; t < vt.numTracks; t++) {
        var best = null;
        for (c = 0; c < vt[t].clips.numItems; c++) { var cl = vt[t].clips[c]; if (!best || F(cl.start) > F(best.start)) best = cl; }
        if (best) lasts.push({ t: t, clip: best });
    }
    // the sample overlay: tracks whose last clip starts within 400 f of the latest-starting last clip
    var latest = 0; for (var i = 0; i < lasts.length; i++) latest = Math.max(latest, F(lasts[i].clip.start));
    var layers = [];
    for (i = 0; i < lasts.length; i++) {
        var L = lasts[i], s = F(L.clip.start);
        if (latest - s > 400) continue;
        layers.push("{" + ['"track":' + (L.t + 1), '"start":' + s, '"end":' + F(L.clip.end), '"in":' + F(L.clip.inPoint),
            '"name":' + q(L.clip.name), '"source":' + q(L.clip.projectItem ? L.clip.projectItem.name : ""),
            '"is_nest":' + (L.clip.projectItem && L.clip.projectItem.isSequence && L.clip.projectItem.isSequence() ? "true" : "false"),
            '"adjustment":' + (L.clip.isAdjustmentLayer && L.clip.isAdjustmentLayer() ? "true" : "false")].join(",") + "}");
    }
    var first = 1e12; for (i = 0; i < lasts.length; i++) if (latest - F(lasts[i].clip.start) <= 400) first = Math.min(first, F(lasts[i].clip.start));
    return "{" + ['"sequence":' + q(seq.name), '"fps":' + (TPS / tpf), '"width":' + seq.frameSizeHorizontal, '"height":' + seq.frameSizeVertical,
        '"v1_end":' + v1End, '"template_frame":' + first, '"template_layers":[' + layers.join(",") + "]"].join(",") + "}";
})();
