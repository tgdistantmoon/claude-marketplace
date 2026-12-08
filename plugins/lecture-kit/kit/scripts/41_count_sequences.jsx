/* 41_count_sequences.jsx — READ-ONLY project check, run before every Premiere step:
   the open project's name and path, the active sequence, how many sequences Premiere lists / has in bins, and
   how many text nests each lecture has ("Text - L<n> ..."). If this isn't the lecture's project, stop. */
(function () {
    var n = app.project.sequences.numSequences, names = [];
    for (var i = 0; i < n; i++) names.push(app.project.sequences[i].name);
    var inBins = 0, perLec = {};
    function walk(it) { for (var k = 0; k < it.children.numItems; k++) { var c = it.children[k];
        if (c.type === ProjectItemType.BIN) walk(c);
        else if (c.isSequence && c.isSequence()) { inBins++; var m = /^Text - (L\d+)/.exec(c.name); if (m) perLec[m[1]] = (perLec[m[1]] || 0) + 1; } } }
    walk(app.project.rootItem);
    var lec = []; for (var k in perLec) lec.push("Text - " + k + " items in bins: " + perLec[k]);
    var act = app.project.activeSequence;
    return "project: " + app.project.name + " (" + app.project.path + ")" +
           " | active sequence: " + (act ? act.name : "none") +
           " | app.project.sequences: " + n + " | sequence items in bins: " + inBins +
           " | " + (lec.length ? lec.join(" | ") : "no text nests yet") +
           " | listed names sample: " + names.slice(0, 6).join(", ");
})();
