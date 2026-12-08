/* 65_swap_plate_image.jsx — ARGS {bin, label, over:1.08, items:[{nest, file, w, h, scale?, pos?:[x,y]}], dryRun}
   Swaps the background image on V2 inside each "Background Plate - L# ##" nest. V2 holds one still, 0..1829 (nest
   frames), Blend Mode 18 and Motion Scale = fill. Everything above it (black solids, CHANGE SETTINGS HERE, textures,
   adjustment layers) turns the image into the dark plate look, so only V2 changes.
   Per nest: imports the file into `bin` (once), removes the V2 timeline clip (its project item stays in the bin),
   places the new still on V2 over exactly the old range, copies the old clip's blend mode, and sets Scale to
   fill x `over` (or `scale`) and optional Position. Refuses if V2 doesn't hold exactly one clip, and checks that no
   other track in the nest changed. Script-only (no menus). */
(function () {
    var a = ARGS, o = [], i, k;
    var root = app.project.rootItem, bin = null;
    for (i = 0; i < root.children.numItems; i++) if (root.children[i].name === a.bin && root.children[i].type === ProjectItemType.BIN) bin = root.children[i];
    if (!bin && !a.dryRun) bin = root.createBin(a.bin);
    function findIn(b, path) { if (!b) return null; for (var q = 0; q < b.children.numItems; q++) { var c = b.children[q]; try { if (c.getMediaPath() === path) return c; } catch (e) {} } return null; }
    function prop(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    for (var n = 0; n < a.items.length; n++) {
        var it = a.items[n], seq = null;
        for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === it.nest) seq = app.project.sequences[i];
        if (!seq) { o.push("NO NEST " + it.nest); continue; }
        if (!/^Background Plate - L\d/.test(seq.name)) { o.push("REFUSED (not a plate nest) " + seq.name); continue; }
        var tpf = Number(seq.timebase), W = seq.frameSizeHorizontal, H = seq.frameSizeVertical, vt = seq.videoTracks, tr = vt[1];
        function F(t) { return Math.round(Number(t.ticks) / tpf); }
        if (tr.clips.numItems !== 1) { o.push("SKIP " + it.nest + ": V2 has " + tr.clips.numItems + " clips"); continue; }
        var old = tr.clips[0], s = F(old.start), e = F(old.end), oldName = old.name, blend = 18;
        try { blend = prop(old.components[0], "Blend Mode").getValue(); } catch (x) {}
        var name = it.file.split("/").pop();
        var sc = it.scale || Math.ceil(Math.max(W / it.w, H / it.h) * 100 * (a.over || 1.08));
        if (oldName === name && !it.scale && !it.pos) { o.push("same " + it.nest + " " + name); }
        if (a.dryRun) { o.push("would swap " + it.nest + " V2 " + s + "-" + e + " '" + oldName.substr(0, 30) + "' -> '" + name.substr(0, 40) + "' scale " + sc); continue; }
        var others = []; for (k = 0; k < vt.numTracks; k++) if (k !== 1) others.push(vt[k].clips.numItems);
        var pi = findIn(bin, it.file);
        if (!pi) { app.project.importFiles([it.file], true, bin, false); pi = findIn(bin, it.file); }
        if (!pi) { o.push("IMPORT FAILED " + name); continue; }
        if (a.label !== undefined) pi.setColorLabel(a.label);
        old.remove(false, false);
        pi.setInPoint(0, 4); pi.setOutPoint((e - s) * tpf / 254016000000, 4);
        tr.overwriteClip(pi, s * tpf / 254016000000);
        var placed = tr.clips.numItems === 1 ? tr.clips[0] : null;
        if (!placed) { o.push("!! " + it.nest + ": V2 has " + tr.clips.numItems + " clips after placing"); continue; }
        if (F(placed.end) !== e) { var t = new Time(); t.ticks = String(Math.round(e * tpf)); placed.end = t; }
        var mo = placed.components[1];
        prop(mo, "Scale").setValue(sc, true);
        if (it.pos) prop(mo, "Position").setValue(it.pos, true);
        prop(placed.components[0], "Blend Mode").setValue(blend, true);
        var chg = []; for (k = 0, j = 0; k < vt.numTracks; k++) if (k !== 1) { if (vt[k].clips.numItems !== others[j]) chg.push("V" + (k + 1)); j++; }
        o.push((chg.length ? "!! OTHER TRACKS CHANGED " + chg.join(",") + " " : "") + it.nest + " V2 " + F(placed.start) + "-" + F(placed.end) + " scale " + sc + " blend " + blend + " " + name.substr(0, 50) + "  (was " + oldName.substr(0, 30) + ")");
    }
    var j;
    return (a.dryRun ? "DRY RUN\n" : "") + o.join("\n");
})();
