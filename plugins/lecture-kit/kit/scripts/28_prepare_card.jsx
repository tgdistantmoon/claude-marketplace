/* 28_prepare_card.jsx — ARGS {nest, layer:"V6", frame}
   Opens the text nest in the timeline/Program Monitor, parks the playhead on `frame`, and selects ONLY the card clip
   on `layer`, ready for double-click → ⌘A → ⌘V in the Program Monitor. */
(function () {
    var a = ARGS, seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.nest) seq = app.project.sequences[i];
    if (!seq) throw new Error("nest not found: " + a.nest);
    app.project.openSequence(seq.sequenceID);
    seq = app.project.activeSequence;
    var tpf = Number(seq.timebase), t = Number(a.layer.substr(1)) - 1, tr = seq.videoTracks[t], clip = null;
    for (i = 0; i < tr.clips.numItems; i++) { var c = tr.clips[i]; if (!clip || Number(c.start.ticks) < Number(clip.start.ticks)) clip = c; }
    // a razored card has several clips: take the one under `frame` (2026-12-07, L1 11-12)
    for (i = 0; i < tr.clips.numItems; i++) { var cc = tr.clips[i]; if (Number(cc.start.ticks) <= a.frame * tpf && a.frame * tpf < Number(cc.end.ticks)) { clip = cc; break; } }
    // isolate: temporarily disable the OTHER card layers so the double-click can only hit this card
    var hidden = [];
    if (a.isolate) {
        var cards = ["V4", "V5", "V6", "V8", "V9"];   // V8 = attribution: hidden too, tall unplaced cards overlap it and confuse the line count
        for (var k = 0; k < cards.length; k++) {
            if (cards[k] === a.layer) continue;
            if (Number(cards[k].substr(1)) > seq.videoTracks.numTracks) continue;
            var tt = seq.videoTracks[Number(cards[k].substr(1)) - 1];
            for (var m = 0; m < tt.clips.numItems; m++) if (!tt.clips[m].disabled) { tt.clips[m].disabled = true; hidden.push(cards[k]); }
        }
    }
    try { clip.disabled = false; } catch (e) {}
    var sel = seq.getSelection();
    for (i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    clip.setSelected(true, true);
    seq.setPlayerPosition(String(a.frame * tpf));
    return "hidden:" + hidden.join(",");
})();
