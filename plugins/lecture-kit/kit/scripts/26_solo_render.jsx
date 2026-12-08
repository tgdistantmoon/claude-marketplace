/* 26_solo_render.jsx — ARGS {name, frame, back}: in nest `name`, renders `frame` once per video track with only that
   track visible (others muted), to inspection/frames/solo_<track>.png. Restores every track's mute state afterwards. */
(function () {
    app.enableQE();
    var nest = null, back = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i];
        if (s.name === ARGS.name) nest = s;
        if (s.name === ARGS.back) back = s;
    }
    app.project.openSequence(nest.sequenceID);
    var vt = nest.videoTracks, q = qe.project.getActiveSequence(), saved = [], o = [];
    for (i = 0; i < vt.numTracks; i++) saved.push(vt[i].isMuted());
    var dir = new File($.fileName).parent.parent.fsName + "/inspection/frames/";
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    try {
        for (var solo = 0; solo < vt.numTracks; solo++) {
            if (vt[solo].clips.numItems === 0) continue;
            for (i = 0; i < vt.numTracks; i++) vt[i].setMute(i === solo ? 0 : 1);
            q.exportFramePNG(tc(ARGS.frame), dir + "solo_V" + (solo + 1) + "_f" + ARGS.frame + ".png");
            o.push("V" + (solo + 1));
        }
    } finally {
        for (i = 0; i < vt.numTracks; i++) vt[i].setMute(saved[i] ? 1 : 0);
        if (back) app.project.openSequence(back.sequenceID);
    }
    return "rendered solo: " + o.join(", ");
})();
