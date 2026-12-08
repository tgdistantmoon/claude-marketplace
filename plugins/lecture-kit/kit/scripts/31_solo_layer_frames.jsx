/* 31_solo_layer_frames.jsx — ARGS {nest, layer:"V5", frames:[...], back}
   In nest `nest` (must NOT be the template), enables only `layer`'s clips (all other tracks muted), renders the frames
   to inspection/frames/solo_<nest>_<layer>_f<frame>.png, then restores mute states. */
(function () {
    var a = ARGS;
    // "Text - L1 16" is the SAMPLE OVERLAY in the L2/L3 projects (never touch it); in the L1 project it is a real overlay.
    if (/L1 16$/.test(a.nest) && !/_L0?1_/.test(app.project.name)) throw new Error("refusing to touch the template");
    app.enableQE();
    var seq = null, back = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) { var s = app.project.sequences[i]; if (s.name === a.nest) seq = s; if (s.name === a.back) back = s; }
    app.project.openSequence(seq.sequenceID);
    var vt = seq.videoTracks, q = qe.project.getActiveSequence(), saved = [], t0 = Number(a.layer.substr(1)) - 1, o = [];
    for (i = 0; i < vt.numTracks; i++) saved.push(vt[i].isMuted());
    var dir = new File($.fileName).parent.parent.fsName + "/inspection/frames/";
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    try {
        for (i = 0; i < vt.numTracks; i++) vt[i].setMute(i === t0 ? 0 : 1);
        for (var k = 0; k < a.frames.length; k++) {
            var path = dir + "solo_" + a.nest.replace(/[^A-Za-z0-9]+/g, "_") + "_" + a.layer + "_f" + a.frames[k] + ".png";
            q.exportFramePNG(tc(a.frames[k]), path); o.push(a.frames[k]);
        }
    } finally {
        for (i = 0; i < vt.numTracks; i++) vt[i].setMute(saved[i] ? 1 : 0);
        if (back) app.project.openSequence(back.sequenceID);
    }
    return "rendered " + a.layer + " at " + o.join(",");
})();
