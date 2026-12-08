/*
 * 07_select_for_copy.jsx
 * ARGS: { targetFrame, templateFrame (start of the parked template stack), firstTrack (default 5 = V6), lastTrack (default 9 = V10) }
 * Selects the template overlay stack (the clip on each of V6–V10 starting within 400 f of templateFrame),
 * puts the playhead at targetFrame, and targets V6 only, ready for Edit > Copy / Paste.
 * Stops if the target space on V6–V10 isn't empty.
 */
(function () {
    var a = (typeof ARGS !== "undefined" && ARGS) || {};
    var FIRST = a.firstTrack || 5, LAST = a.lastTrack || 9;
    if (a.templateFrame === undefined) throw new Error("ARGS.templateFrame is required");
    if (a.targetFrame === undefined) throw new Error("ARGS.targetFrame is required");
    var seq = app.project.activeSequence, vt = seq.videoTracks, tpf = Number(seq.timebase);
    var target = a.targetFrame * tpf, s0 = Infinity, e0 = 0, clips = [];
    for (var t = FIRST; t <= LAST; t++) {
        var c = null;
        for (var j = 0; j < vt[t].clips.numItems; j++) {
            var sf = Number(vt[t].clips[j].start.ticks) / tpf;
            if (sf >= a.templateFrame && sf <= a.templateFrame + 400) { c = vt[t].clips[j]; break; }
        }
        if (!c) throw new Error("No template clip on V" + (t + 1));
        clips.push(c); s0 = Math.min(s0, Number(c.start.ticks)); e0 = Math.max(e0, Number(c.end.ticks));
    }
    var len = e0 - s0;
    for (t = FIRST; t <= LAST; t++)
        for (var k = 0; k < vt[t].clips.numItems; k++) {
            var x = vt[t].clips[k];
            if (Number(x.start.ticks) < target + len && Number(x.end.ticks) > target)
                throw new Error("V" + (t + 1) + " already has '" + x.name + "' at the target. Nothing changed.");
        }
    var sel = seq.getSelection();
    for (var i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    for (i = 0; i < clips.length; i++) clips[i].setSelected(true, true);
    seq.setPlayerPosition(String(target));
    for (t = 0; t < vt.numTracks; t++) vt[t].setTargeted(t === FIRST, true);
    for (t = 0; t < seq.audioTracks.numTracks; t++) seq.audioTracks[t].setTargeted(false, true);
    return "Selected " + clips.length + " template clips (frames " + s0 / tpf + "-" + e0 / tpf + "), playhead at " + a.targetFrame + ", V" + (FIRST + 1) + " targeted";
})();
