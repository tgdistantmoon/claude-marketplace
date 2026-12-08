/* 43_sequence_markers.jsx — ARGS {seq, del:false, prefix:""}
   prefix: with del:true, delete only markers whose name starts with it (e.g. "Music hit"); others are kept.
   Lists the sequence (timeline) markers of `seq`; with del:true deletes them all. Clip markers are not touched. */
(function () {
    var a = ARGS, seq = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), ms = seq.markers, list = [], m = ms.getFirstMarker();
    while (m) { list.push(m); m = ms.getNextMarker(m); }
    var o = [];
    for (i = 0; i < list.length && i < 15; i++) o.push(Math.round(Number(list[i].start.ticks) / tpf) + (list[i].name ? " '" + list[i].name + "'" : ""));
    if (a.del) for (i = 0; i < list.length; i++) if (!a.prefix || (list[i].name || "").indexOf(a.prefix) === 0) ms.deleteMarker(list[i]);
    var left = 0; m = ms.getFirstMarker(); while (m) { left++; m = ms.getNextMarker(m); }
    return list.length + " marker(s)" + (list.length ? " e.g. frames " + o.join(", ") : "") + (a.del ? "; deleted, " + left + " left" : "");
})();
