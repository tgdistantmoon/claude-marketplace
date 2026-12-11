/* 18_export_nest_frames.jsx — exports still PNGs of a nest at given frames (to inspection/frames/), then re-opens the lecture timeline.
   ARGS {name, frames:[...], back:"HOC_MON01_L02_ROUGH-CUT_1.1"} . Changes nothing in the project. */
(function () {
    app.enableQE();
    var nest = null, back = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i];
        if (s.name === ARGS.name) nest = s;
        if (s.name === ARGS.back) back = s;
    }
    if (!nest) throw new Error("not found: " + ARGS.name);
    var dir = new Folder(new File($.fileName).parent.parent.fsName + "/inspection/frames");
    if (!dir.exists) dir.create();
    app.project.openSequence(nest.sequenceID);
    var q = qe.project.getActiveSequence(), out = [];
    function tc(f) { var s = Math.floor(f / 24), fr = f % 24; function p(n) { return (n < 10 ? "0" : "") + n; }
        return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60) + ":" + p(fr); }
    for (i = 0; i < ARGS.frames.length; i++) {
        var f = ARGS.frames[i], path = dir.fsName + "/" + ARGS.name.replace(/[^A-Za-z0-9]+/g, "_") + "_f" + f + ".png";
        q.exportFramePNG(tc(f), path);
        out.push(path);
    }
    if (back) app.project.openSequence(back.sequenceID);
    return out.join("\n");
})();
