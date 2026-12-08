/* 76_duplicate_sequence.jsx — ARGS {src, name}
   Duplicates sequence `src` (Sequence.clone: same bin, nests shared, nothing re-rendered), renames the copy to `name`
   and opens it. Stops if `name` already exists. The original stays untouched as a backup. */
(function () {
    var a = ARGS, src = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) { var s = app.project.sequences[i]; if (s.name === a.name) throw new Error("already exists: " + a.name); if (s.name === a.src) src = s; }
    if (!src) throw new Error("not found: " + a.src);
    var before = {}; for (i = 0; i < app.project.sequences.numSequences; i++) before[app.project.sequences[i].sequenceID] = 1;
    src.clone();
    var copy = null; for (i = 0; i < app.project.sequences.numSequences; i++) if (!before[app.project.sequences[i].sequenceID]) copy = app.project.sequences[i];
    if (!copy) throw new Error("clone failed");
    copy.name = a.name; copy.projectItem.name = a.name;
    app.project.openSequence(copy.sequenceID);
    return "duplicated '" + a.src + "' -> '" + copy.name + "' (opened)";
})();
