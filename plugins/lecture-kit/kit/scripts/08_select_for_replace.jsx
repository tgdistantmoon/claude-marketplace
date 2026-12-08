/*
 * 08_select_for_replace.jsx
 * ARGS: { track (0-based video track), startFrame, itemName }
 * Selects ONLY the clip on that track starting at startFrame, and selects the
 * project item named itemName in the Project panel, ready for
 * Clip > Replace With Clip > From Bin.
 */
(function () {
    var a = ARGS;
    var seq = app.project.activeSequence, tpf = Number(seq.timebase);
    var tr = seq.videoTracks[a.track], clip = null;
    for (var i = 0; i < tr.clips.numItems; i++)
        if (Math.abs(Number(tr.clips[i].start.ticks) / tpf - a.startFrame) < 0.5) clip = tr.clips[i];
    if (!clip) throw new Error("No clip on V" + (a.track + 1) + " at frame " + a.startFrame);

    function find(node) {
        for (var j = 0; j < node.children.numItems; j++) {
            var c = node.children[j];
            if (c.name === a.itemName && c.type !== ProjectItemType.BIN) return c;
            if (c.type === ProjectItemType.BIN) { var r = find(c); if (r) return r; }
        }
        return null;
    }
    var item = find(app.project.rootItem);
    if (!item) throw new Error("Project item not found: " + a.itemName);

    var sel = seq.getSelection();
    for (i = 0; sel && i < sel.length; i++) sel[i].setSelected(false, true);
    clip.setSelected(true, true);
    item.select();
    return "Selected V" + (a.track + 1) + " '" + clip.name + "' @" + a.startFrame + " and project item '" + item.name + "'";
})();
