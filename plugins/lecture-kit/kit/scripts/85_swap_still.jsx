/* 85_swap_still.jsx — ARGS {seq, track:4, bin:"L02 Archival (Claude)", items:[{start, file, scale, pos:[x,y]}], label, dryRun}
   Swaps the archival still on V4 (or `track`) that starts at `start` for a new file, over exactly the same range:
   imports the file into `bin` (once), removes the old timeline clip (its project item stays in the bin), places the new
   still, and sets Motion Scale / Position (pass the scale that gives the same framing: old scale x old width / new width)
   and the old clip's Opacity blend mode. V5-V7 (paper, adjustment, ZOOM) are separate clips and are not touched.
   Refuses keyed Scale/Position on the old clip. Checks that the track's clip count is unchanged and no other track changed.
   Used for Caleb's "low res" notes (higher-res or Topaz-upscaled copy of the same image) and image replacements. */
(function () {
    var a = ARGS, o = [], i, k, seq = null;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found: " + a.seq);
    var tpf = Number(seq.timebase), vt = seq.videoTracks, ti = (a.track || 4) - 1, tr = vt[ti];
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    function prop(cmp, name) { for (var p = 0; p < cmp.properties.numItems; p++) if (cmp.properties[p].displayName === name) return cmp.properties[p]; return null; }
    function motion(c) { for (var q = 0; q < c.components.numItems; q++) if (c.components[q].displayName === "Motion") return c.components[q]; return null; }
    var root = app.project.rootItem, bin = null;
    for (i = 0; i < root.children.numItems; i++) if (root.children[i].name === a.bin && root.children[i].type === ProjectItemType.BIN) bin = root.children[i];
    if (!bin && !a.dryRun) bin = root.createBin(a.bin);
    function findIn(b, path) { if (!b) return null; for (var q = 0; q < b.children.numItems; q++) { var c = b.children[q]; try { if (c.getMediaPath() === path) return c; } catch (e) {} } return null; }
    for (var n = 0; n < a.items.length; n++) {
        var it = a.items[n], old = null;
        for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === it.start) old = tr.clips[i];
        if (!old) { o.push("NO CLIP at " + it.start); continue; }
        var s = F(old.start), e = F(old.end), oldName = old.name, mo = motion(old);
        if (prop(mo, "Scale").isTimeVarying() || prop(mo, "Position").isTimeVarying()) { o.push("REFUSED keyed motion " + oldName); continue; }
        var blend = 18; try { blend = prop(old.components[0], "Blend Mode").getValue(); } catch (x) {}
        var name = it.file.split("/").pop();
        if (a.dryRun) { o.push("would swap V" + (ti + 1) + " " + s + "-" + e + " '" + oldName.substr(0, 30) + "' -> '" + name.substr(0, 50) + "' scale " + it.scale + " pos " + it.pos); continue; }
        var counts = []; for (k = 0; k < vt.numTracks; k++) counts.push(vt[k].clips.numItems);
        var pi = findIn(bin, it.file);
        if (!pi) { app.project.importFiles([it.file], true, bin, false); pi = findIn(bin, it.file); }
        if (!pi) { o.push("IMPORT FAILED " + name); continue; }
        if (a.label !== undefined) pi.setColorLabel(a.label);
        old.remove(false, false);
        pi.setInPoint(0, 4); pi.setOutPoint((e - s) * tpf / 254016000000, 4);
        tr.overwriteClip(pi, s * tpf / 254016000000);
        var placed = null; for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === s) placed = tr.clips[i];
        if (!placed) { o.push("!! nothing placed at " + s); continue; }
        if (F(placed.end) !== e) { var t = new Time(); t.ticks = String(Math.round(e * tpf)); placed.end = t; }
        var m2 = motion(placed);
        prop(m2, "Scale").setValue(it.scale, true);
        if (it.pos) prop(m2, "Position").setValue(it.pos, true);
        prop(placed.components[0], "Blend Mode").setValue(blend, true);
        var chg = []; for (k = 0; k < vt.numTracks; k++) if (vt[k].clips.numItems !== counts[k]) chg.push("V" + (k + 1));
        o.push((chg.length ? "!! CLIP COUNT CHANGED " + chg.join(",") + " " : "") + "V" + (ti + 1) + " " + F(placed.start) + "-" + F(placed.end) + " scale " + it.scale + " blend " + blend + " " + name.substr(0, 50) + "  (was " + oldName.substr(0, 30) + ")");
    }
    return (a.dryRun ? "DRY RUN\n" : "") + o.join("\n");
})();
