/* 46_extend_nest_layer.jsx — ARGS {nest, layer:"V6", clipEnd (current end frame, identifies the clip), newEnd, back}
   Inside `nest`, moves the end of the clip on `layer` that ends at clipEnd to newEnd (keyframes unaffected: they sit
   earlier in the clip). Refuses if another clip on that layer is in the way. Re-opens `back` afterwards. */
(function () {
    var a = ARGS, nest = null, back = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i]; if (s.name === a.nest) nest = s; if (s.name === a.back) back = s;
    }
    if (!nest) throw new Error("nest not found: " + a.nest);
    app.project.openSequence(nest.sequenceID); nest = app.project.activeSequence;
    var tpf = Number(nest.timebase), tr = nest.videoTracks[Number(a.layer.substr(1)) - 1], clip = null;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function T(f) { var t = new Time(); t.ticks = String(Math.round(f * tpf)); return t; }
    for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].end) === a.clipEnd) clip = tr.clips[i];
    if (!clip) throw new Error(a.layer + ": no clip ending at " + a.clipEnd + " in " + a.nest);
    for (i = 0; i < tr.clips.numItems; i++) { var x = tr.clips[i];
        if (x !== clip && F(x.start) < a.newEnd && F(x.end) > a.clipEnd) throw new Error(a.layer + ": clip in the way at " + F(x.start)); }
    var s0 = F(clip.start);
    clip.end = T(a.newEnd);
    for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === s0) clip = tr.clips[i];
    var r = a.nest + " " + a.layer + " '" + clip.name + "' f" + F(clip.start) + "-f" + F(clip.end);
    if (back) app.project.openSequence(back.sequenceID);
    if (F(clip.end) !== a.newEnd) throw new Error("extend failed: " + r);
    return "OK " + r;
})();
