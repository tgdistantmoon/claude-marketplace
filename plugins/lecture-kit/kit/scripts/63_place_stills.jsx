/* 63_place_stills.jsx — ARGS {seq, track:"V4", bin:"L02 Archival (Claude)", blend:18, items:[{file, start, end, w, h, posY}], over:1.08, label:<0-15>, dryRun}
   Places archival stills on one track at exact frames (start..end), never over anything: refuses any item whose range
   touches an existing clip on that track. Imports each file once into `bin` (made if missing). Scale = fill frame x `over`
   (stills are scaled from source pixels, as the editor's own V4 stills are); Opacity blend mode copied from the editor's (18).
   Checks after each placement that the track gained exactly that one clip and no other clip moved. */
(function () {
    var a = ARGS, seq = null, i, o = [];
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), tr = seq.videoTracks[Number(a.track.substr(1)) - 1], W = seq.frameSizeHorizontal, H = seq.frameSizeVertical;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function snap() { var s = []; for (var k = 0; k < tr.clips.numItems; k++) s.push(F(tr.clips[k].start) + "-" + F(tr.clips[k].end) + ":" + tr.clips[k].name); return s; }
    var root = app.project.rootItem, bin = null;
    for (i = 0; i < root.children.numItems; i++) if (root.children[i].name === a.bin && root.children[i].type === ProjectItemType.BIN) bin = root.children[i];
    if (!bin && !a.dryRun) bin = root.createBin(a.bin);
    function findIn(b, path) { if (!b) return null; for (var k = 0; k < b.children.numItems; k++) { var c = b.children[k]; try { if (c.getMediaPath() === path) return c; } catch (e) {} } return null; }
    for (var n = 0; n < a.items.length; n++) {
        var it = a.items[n], clash = null, before = snap();
        for (i = 0; i < tr.clips.numItems; i++) { var c = tr.clips[i]; if (F(c.start) < it.end && F(c.end) > it.start) clash = c; }
        var name = it.file.split("/").pop();
        if (clash) { o.push("SKIP " + it.start + "-" + it.end + " " + name + ": overlaps " + clash.name + " " + F(clash.start) + "-" + F(clash.end)); continue; }
        var sc = Math.ceil(Math.max(W / it.w, H / it.h) * 100 * (a.over || 1.08));
        if (a.dryRun) { o.push("would place " + it.start + "-" + it.end + " scale " + sc + " " + name); continue; }
        var pi = findIn(bin, it.file);
        if (!pi) { app.project.importFiles([it.file], true, bin, false); pi = findIn(bin, it.file); }
        if (!pi) { o.push("IMPORT FAILED " + name); continue; }
        if (a.label !== undefined) pi.setColorLabel(a.label);   // timeline clips take the item's label when placed (7 = Mango: 'Claude, check me')
        var len = (it.end - it.start) * tpf / 254016000000;
        pi.setInPoint(0, 4); pi.setOutPoint(len, 4);
        tr.overwriteClip(pi, (it.start * tpf / 254016000000));
        var placed = null; for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === it.start) placed = tr.clips[i];
        if (!placed) { o.push("NOT FOUND after place " + name); continue; }
        if (F(placed.end) !== it.end) { var t = new Time(); t.ticks = String(Math.round(it.end * tpf)); placed.end = t; }
        var after = snap(), lost = [];
        for (i = 0; i < before.length; i++) { var f = false; for (var j = 0; j < after.length; j++) if (after[j] === before[i]) f = true; if (!f) lost.push(before[i]); }
        if (lost.length || after.length !== before.length + 1) o.push("!! TRACK CHANGED: lost " + lost.join(", ") + " count " + before.length + "->" + after.length);
        var mo = placed.components[1], op = placed.components[0];
        for (i = 0; i < mo.properties.numItems; i++) if (mo.properties[i].displayName === "Scale") mo.properties[i].setValue(sc, true);
        for (i = 0; i < op.properties.numItems; i++) if (op.properties[i].displayName === "Blend Mode") { op.properties[i].setValue(a.blend, true); break; }
        if (it.posY) for (i = 0; i < mo.properties.numItems; i++) if (mo.properties[i].displayName === "Position") mo.properties[i].setValue([0.5, it.posY], true);
        o.push("placed " + F(placed.start) + "-" + F(placed.end) + " scale " + sc + " " + name);
    }
    return (a.dryRun ? "DRY RUN\n" : "") + o.join("\n");
})();
