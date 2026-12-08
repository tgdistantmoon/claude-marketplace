/* 29_shift_text.jsx — ARGS {nest, layer:"V6", dy, at (optional nest frame)}  (dy in pixels of the 2160-high frame, + = down)
   Moves the card's text layer (Text component Position) vertically by dy. Returns old/new Position. */
(function () {
    var a = ARGS, seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + a.nest);
    var tr = seq.videoTracks[Number(a.layer.substr(1)) - 1], clip = null;
    for (i = 0; i < tr.clips.numItems; i++) { var c = tr.clips[i]; if (!clip || Number(c.start.ticks) < Number(clip.start.ticks)) clip = c; }
    if (a.at !== undefined) { var tpf = Number(seq.timebase); for (i = 0; i < tr.clips.numItems; i++) { var cc = tr.clips[i]; if (Number(cc.start.ticks) <= a.at * tpf && a.at * tpf < Number(cc.end.ticks)) { clip = cc; break; } } }   // `at` (nest frame): shift the clip under it (razored cards)
    var txt = null;
    for (i = 0; i < clip.components.numItems; i++) if (clip.components[i].matchName === "AE.ADBE Text") txt = clip.components[i];
    if (!txt) throw new Error("no Text component on " + a.layer);
    var pos = null;
    for (i = 0; i < txt.properties.numItems; i++) if (txt.properties[i].displayName === "Position") { pos = txt.properties[i]; break; }
    var v = pos.getValue(), nv = [v[0], v[1] + a.dy / 2160];
    pos.setValue(nv, true);
    var chk = pos.getValue();
    return "Position y " + v[1].toFixed(5) + " -> " + chk[1].toFixed(5);
})();
