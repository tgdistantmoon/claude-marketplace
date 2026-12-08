/* 68_place_music_bed.jsx — ARGS {seq, track:5, replaceAt:frame, end:frame, file, bin, label, level?}
   end   = the bed's last frame (clip start + bed length). Other clips on the track may stay (e.g. an end tag) as long
           as none overlaps replaceAt–end; the check runs BEFORE anything is removed.
   level = Volume Level to use if the editor's clip is already gone (otherwise the old clip's level is copied).
   Replaces the editor's music clip on audio `track` that starts at `replaceAt` with a looped bed WAV (from
   tools/audio/loop_bed.py) placed at the same frame. Copies the old clip's Volume Level. The old timeline clip is
   removed; its project item stays in the bin. Refuses if anything else on the track overlaps the bed. Audio only. */
(function () {
    var a = ARGS, seq = null, i;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found");
    var tpf = Number(seq.timebase), tr = seq.audioTracks[a.track - 1], old = null;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.replaceAt) old = tr.clips[i];
    if (!old && a.level === undefined) throw new Error("no clip at " + a.replaceAt + " (pass level to place anyway)");
    if (a.end === undefined) throw new Error("pass end (bed end frame)");
    for (i = 0; i < tr.clips.numItems; i++) { var x = tr.clips[i]; if (x === old || (old && F(x.start) === a.replaceAt)) continue;
        if (F(x.start) < a.end && F(x.end) > a.replaceAt) throw new Error("clip " + x.name + " " + F(x.start) + "-" + F(x.end) + " overlaps the bed; nothing changed"); }
    var lvl = (a.level !== undefined) ? a.level : null; if (old) try { var vc = old.components[0]; for (i = 0; i < vc.properties.numItems; i++) if (vc.properties[i].displayName === "Level") lvl = vc.properties[i].getValue(); } catch (e) {}
    var root = app.project.rootItem, bin = null;
    for (i = 0; i < root.children.numItems; i++) if (root.children[i].name === a.bin && root.children[i].type === ProjectItemType.BIN) bin = root.children[i];
    if (!bin) bin = root.createBin(a.bin);
    var pi = null; function find() { for (i = 0; i < bin.children.numItems; i++) { try { if (bin.children[i].getMediaPath() === a.file) pi = bin.children[i]; } catch (e) {} } }
    find(); if (!pi) { app.project.importFiles([a.file], true, bin, false); find(); }   // reuse an earlier import (no duplicates)
    if (!pi) throw new Error("import failed");
    if (a.label !== undefined) pi.setColorLabel(a.label);
    var oldName = old ? old.name : "(none)", vBefore = 0; for (i = 0; i < seq.videoTracks.numTracks; i++) vBefore += seq.videoTracks[i].clips.numItems;
    if (old) old.remove(false, false);
    tr.overwriteClip(pi, a.replaceAt * tpf / 254016000000);
    var c = null; for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.replaceAt) c = tr.clips[i];
    if (!c) throw new Error("placed clip not found");
    if (lvl !== null) { var v = c.components[0]; for (i = 0; i < v.properties.numItems; i++) if (v.properties[i].displayName === "Level") v.properties[i].setValue(lvl, true); }
    var vAfter = 0; for (i = 0; i < seq.videoTracks.numTracks; i++) vAfter += seq.videoTracks[i].clips.numItems;
    return "A" + a.track + ": '" + oldName + "' -> " + c.name + " " + F(c.start) + "-" + F(c.end) + " Level " + lvl + (vAfter !== vBefore ? " !! VIDEO CLIP COUNT CHANGED " + vBefore + "->" + vAfter : " (video untouched)");
})();
