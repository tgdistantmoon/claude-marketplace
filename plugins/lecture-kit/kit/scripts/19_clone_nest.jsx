/* 19_clone_nest.jsx — ARGS {src, name, binPath:["TEXT OVERLAYS","TEXT"], back:"<lecture sequence>"}
   Duplicates nest sequence `src` as `name` and files it in binPath. Re-opens `back` afterwards. Stops if `name` exists. */
(function () {
    var a = ARGS, src = null, back = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i];
        if (s.name === a.name) return "'" + a.name + "' already exists, reusing it";
        if (s.name === a.src) src = s;
        if (s.name === a.back) back = s;
    }
    if (!src) throw new Error("source nest not found: " + a.src);
    var bin = app.project.rootItem;
    for (i = 0; i < a.binPath.length; i++) {
        var nx = null;
        for (var j = 0; j < bin.children.numItems; j++) if (bin.children[j].name === a.binPath[i] && bin.children[j].type === ProjectItemType.BIN) nx = bin.children[j];
        if (!nx) throw new Error("bin not found: " + a.binPath.join("/"));
        bin = nx;
    }
    var before = {};
    for (i = 0; i < app.project.sequences.numSequences; i++) before[app.project.sequences[i].sequenceID] = 1;
    src.clone();
    var made = null;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (!before[app.project.sequences[i].sequenceID]) made = app.project.sequences[i];
    if (!made) throw new Error("clone failed");
    made.name = a.name;
    made.projectItem.moveBin(bin);
    if (back) app.project.openSequence(back.sequenceID);
    return "created '" + a.name + "' in " + a.binPath.join("/");
})();
