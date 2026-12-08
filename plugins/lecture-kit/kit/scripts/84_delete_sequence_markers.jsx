/* 84_delete_sequence_markers.jsx — ARGS {seq, dryRun}
   Deletes EVERY sequence marker on `seq` (clip markers untouched). Save a record first with 44_markers_detail.jsx. */
(function () {
    var a = ARGS, s = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) s = app.project.sequences[i];
    if (!s) throw new Error("sequence not found: " + a.seq);
    var ms = s.markers, list = [], m = ms.getFirstMarker();
    while (m) { list.push(m); m = ms.getNextMarker(m); }
    if (a.dryRun) return "DRY RUN: " + list.length + " markers";
    for (i = 0; i < list.length; i++) ms.deleteMarker(list[i]);
    return "deleted " + list.length + ", left " + ms.numMarkers;
})();
