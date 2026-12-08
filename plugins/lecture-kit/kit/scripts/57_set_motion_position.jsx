/* 57_set_motion_position.jsx — ARGS {nest, layer:"V8", pos:[x,y] (normalized), dryRun}
   Sets the Motion > Position (static value, no keys) of the one clip on a nest layer. Used after copy_layer.py:
   the copied clip carries the SOURCE nest's Motion offset, so each target's own offset is put back.
   Refuses if Position is keyframed. Returns old -> new. */
(function () {
    var a = ARGS, seq = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + a.nest);
    var tr = seq.videoTracks[Number(a.layer.substr(1)) - 1];
    if (tr.clips.numItems !== 1) throw new Error(a.layer + ": expected 1 clip, found " + tr.clips.numItems);
    var clip = tr.clips[0], mo = null, p = null;
    for (i = 0; i < clip.components.numItems; i++) if (clip.components[i].matchName === "AE.ADBE Motion") mo = clip.components[i];
    for (i = 0; i < mo.properties.numItems; i++) if (mo.properties[i].displayName === "Position") p = mo.properties[i];
    if (p.isTimeVarying()) throw new Error("Position is keyframed");
    var old = p.getValue();
    if (!a.dryRun) p.setValue([Number(a.pos[0]), Number(a.pos[1])], true);
    return a.nest + " " + a.layer + " Position " + old + (a.dryRun ? " (dry run) " : " -> ") + p.getValue();
})();
