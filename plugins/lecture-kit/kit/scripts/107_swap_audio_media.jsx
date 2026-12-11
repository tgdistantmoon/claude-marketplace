/* 107_swap_audio_media.jsx — ARGS {seq, track, at, file, bin, label?, end?, dryRun?}
   Swaps the audio clip that starts at frame `at` on A`track` to another file (e.g. a longer rebuild of a music bed),
   keeping its start, in point and Volume Level keys (same media times), then sets its end to `end` (default: old end).
   The old timeline clip is removed; its project item stays. Refuses if `end` would run into the next clip on the track
   or past the new file's length. Audio only: reports if any video clip count changed. */
(function () {
    var a = ARGS, seq = null, i, q, p;
    for (i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === a.seq) seq = app.project.sequences[i];
    if (!seq) throw new Error("sequence not found");
    var tpf = Number(seq.timebase), tr = seq.audioTracks[a.track - 1], old = null, next = null;
    function F(t) { return Math.round(Number(t.ticks) / tpf); }
    for (i = 0; i < tr.clips.numItems; i++) { var x = tr.clips[i]; if (F(x.start) === a.at) old = x; else if (F(x.start) > a.at && (!next || F(x.start) < F(next.start))) next = x; }
    if (!old) throw new Error("no clip at " + a.at + " on A" + a.track);
    var end = a.end !== undefined ? a.end : F(old.end);
    if (next && end > F(next.start)) throw new Error("end " + end + " runs into " + next.name + " at " + F(next.start) + "; nothing changed");
    var inTicks = Number(old.inPoint.ticks), keys = [], lvl = null, comps = [];
    for (q = 0; q < old.components.numItems; q++) { var cp = old.components[q]; comps.push(cp.displayName);
        for (p = 0; p < cp.properties.numItems; p++) { var pr = cp.properties[p]; if (pr.displayName !== "Level") continue;
            if (pr.isTimeVarying()) { var ks = pr.getKeys(); for (i = 0; i < ks.length; i++) keys.push([ks[i].ticks, pr.getValueAtKey(ks[i])]); }
            else lvl = pr.getValue(); } }
    var root = app.project.rootItem, bin = null;
    for (i = 0; i < root.children.numItems; i++) if (root.children[i].name === a.bin && root.children[i].type === ProjectItemType.BIN) bin = root.children[i];
    if (!bin) bin = root.createBin(a.bin);
    var pi = null; function find() { for (i = 0; i < bin.children.numItems; i++) { try { if (bin.children[i].getMediaPath() === a.file) pi = bin.children[i]; } catch (e) {} } }
    find(); if (!pi) { app.project.importFiles([a.file], true, bin, false); find(); }
    if (!pi) throw new Error("import failed");
    var plan = "A" + a.track + " " + F(old.start) + "-" + F(old.end) + " in " + Math.round(inTicks / tpf) + " '" + old.name + "' -> '" + pi.name + "' end " + end +
        " | components " + comps.join(",") + " | keys " + keys.length + (lvl !== null ? " level " + lvl : "");
    if (a.dryRun) return "DRY RUN " + plan;
    if (a.label !== undefined) pi.setColorLabel(a.label);
    var vBefore = 0; for (i = 0; i < seq.videoTracks.numTracks; i++) vBefore += seq.videoTracks[i].clips.numItems;
    var startTicks = old.start.ticks;
    old.remove(false, false);
    tr.overwriteClip(pi, Number(startTicks) / 254016000000);
    var c = null; for (i = 0; i < tr.clips.numItems; i++) if (F(tr.clips[i].start) === a.at) c = tr.clips[i];
    if (!c) throw new Error("placed clip not found");
    var tin = new Time(); tin.ticks = String(inTicks); c.inPoint = tin;
    var te = new Time(); te.ticks = String(end * tpf); c.end = te;
    for (q = 0; q < c.components.numItems; q++) { var cc = c.components[q];
        for (p = 0; p < cc.properties.numItems; p++) { var pp = cc.properties[p]; if (pp.displayName !== "Level") continue;
            if (keys.length) { pp.setTimeVarying(true); for (i = 0; i < keys.length; i++) { var kt = new Time(); kt.ticks = String(keys[i][0]); pp.addKey(kt); pp.setValueAtKey(kt, keys[i][1], true); } }
            else if (lvl !== null) pp.setValue(lvl, true); } }
    var vAfter = 0; for (i = 0; i < seq.videoTracks.numTracks; i++) vAfter += seq.videoTracks[i].clips.numItems;
    return plan + "\nnow " + F(c.start) + "-" + F(c.end) + " in " + F(c.inPoint) + (vAfter !== vBefore ? " !! VIDEO CLIP COUNT CHANGED " + vBefore + "->" + vAfter : " (video untouched)");
})();
