/*
 * 04_build_stack.jsx
 * Builds a new overlay stack on V6–V10 at a target frame, using the first
 * overlay stack as the template:
 *   - places each layer (with the duplicated Text / Background Plate nests)
 *     at the same offset from the stack start, with the same in point and length
 *   - adds the same effects (via QE), copies every static setting,
 *     and recreates every keyframe at the same timeline offset
 * Stops before changing anything if a required effect can't be found
 * or the target space isn't empty.
 * Writes inspection/04_build_result.txt.
 */
var CFG = {
    firstTrack: 5, lastTrack: 9,          // V6–V10
    targetFrame: 1858,                    // new stack start (from 02_prep)
    // per track: which project item to use (null = same as first stack)
    sources: { 5: null, 6: "Background Plate - L2 02", 7: null, 8: "Text - L2 02", 9: "Text - L2 02" },
    keepAudioTracks: 2                    // A1 (lecture) + A2 exist in the lecture; anything above is created by nest placement
};
var TPS = 254016000000;
var out = [], warn = 0;
function say(s) { out.push(s); $.writeln(s); }
function W(s) { warn++; say("  WARN: " + s); }
function mkT(ticks) { var t = new Time(); t.ticks = String(Math.round(ticks)); return t; }
function N(t) { return Number(t.ticks); }

function findItemByName(node, name) {
    for (var i = 0; i < node.children.numItems; i++) {
        var c = node.children[i];
        if (c.name === name && c.type !== ProjectItemType.BIN) return c;
        if (c.type === ProjectItemType.BIN) { var r = findItemByName(c, name); if (r) return r; }
    }
    return null;
}
function clipAt(track, startTicks, tpf) {
    for (var i = 0; i < track.clips.numItems; i++)
        if (Math.abs(N(track.clips[i].start) - startTicks) < tpf / 2) return track.clips[i];
    return null;
}
function qeClipAt(qeTrack, startSec) {
    for (var i = 0; i < qeTrack.numItems; i++) {
        var it = qeTrack.getItemAt(i);
        if (it && it.type !== "Empty" && Math.abs(Number(it.start.secs) - startSec) < 0.02) return it;
    }
    return null;
}

(function main() {
    try {
        app.enableQE();
        var seq = app.project.activeSequence, vt = seq.videoTracks;
        var tpf = Number(seq.timebase);
        var target = CFG.targetFrame * tpf;
        var qeSeq = qe.project.getActiveSequence();

        // ---- template + checks (no changes yet) ----
        var tmpl = [], stackStart = Infinity, stackEnd = 0;
        for (var t = CFG.firstTrack; t <= CFG.lastTrack; t++) {
            var a = vt[t].clips[0];
            tmpl.push(a);
            stackStart = Math.min(stackStart, N(a.start)); stackEnd = Math.max(stackEnd, N(a.end));
        }
        var shift = target - stackStart, len = stackEnd - stackStart;
        for (t = CFG.firstTrack; t <= CFG.lastTrack; t++)
            for (var k = 0; k < vt[t].clips.numItems; k++) {
                var c0 = vt[t].clips[k];
                if (N(c0.start) < target + len && N(c0.end) > target)
                    throw new Error("V" + (t + 1) + " already has '" + c0.name + "' in the target range. Nothing changed.");
            }
        var effects = {}, srcItems = [];
        for (var i = 0; i < tmpl.length; i++) {
            t = CFG.firstTrack + i;
            var nm = CFG.sources[t];
            var item = nm ? findItemByName(app.project.rootItem, nm) : tmpl[i].projectItem;
            if (!item) throw new Error("Project item not found: " + nm + ". Nothing changed.");
            srcItems.push(item);
            for (var ci = 2; ci < tmpl[i].components.numItems; ci++) {
                var dn = tmpl[i].components[ci].displayName;
                if (!effects[dn]) {
                    var fx = null;
                    try { fx = qe.project.getVideoEffectByName(dn); } catch (e) {}
                    if (!fx) throw new Error("Effect not found by name: '" + dn + "'. Nothing changed.");
                    effects[dn] = fx;
                }
            }
        }
        say("Template stack frames " + stackStart / tpf + "-" + stackEnd / tpf + " -> new stack at frame " + CFG.targetFrame);

        // protect audio: snapshot + lock every audio track (abort if locking isn't possible)
        var at = seq.audioTracks, audioSig = [], audioLock = [];
        function sig(tr) { var s = []; for (var q = 0; q < tr.clips.numItems; q++) s.push(tr.clips[q].start.ticks + ":" + tr.clips[q].end.ticks); return s.join(","); }
        for (var a0 = 0; a0 < at.numTracks; a0++) { audioSig.push(sig(at[a0])); audioLock.push(at[a0].isLocked()); }
        if (at.numTracks !== CFG.keepAudioTracks) throw new Error("Expected " + CFG.keepAudioTracks + " audio tracks, found " + at.numTracks + ". Nothing changed.");
        if (typeof at[0].setLocked !== "function") throw new Error("Can't lock audio tracks from script. Nothing changed.");
        for (a0 = 0; a0 < at.numTracks; a0++) at[a0].setLocked(1);
        say("Audio tracks locked for the build");

        // clear selection from 02_prep
        try { var sel = seq.getSelection(); for (var s = 0; sel && s < sel.length; s++) sel[s].setSelected(false, true); } catch (e) {}

        // ---- build ----
        for (i = 0; i < tmpl.length; i++) {
            t = CFG.firstTrack + i;
            var A = tmpl[i], src = srcItems[i];
            var wantStart = N(A.start) + shift, wantIn = N(A.inPoint), dur = N(A.end) - N(A.start);
            say("V" + (t + 1) + ": '" + src.name + "' at frame " + wantStart / tpf);

            // place: set source in/out marks, overwrite, restore marks
            var oldIn = null, oldOut = null;
            try { oldIn = src.getInPoint(); oldOut = src.getOutPoint(); } catch (e) {}
            src.setInPoint(wantIn / TPS, 4);
            src.setOutPoint((wantIn + dur) / TPS, 4);
            vt[t].overwriteClip(src, String(wantStart));
            try { if (oldIn) src.setInPoint(oldIn.seconds, 4); if (oldOut) src.setOutPoint(oldOut.seconds, 4); } catch (e) {}

            // remove the nest's audio that Premiere placed on new tracks
            for (var ax = CFG.keepAudioTracks; ax < seq.audioTracks.numTracks; ax++) {
                var atr = seq.audioTracks[ax];
                for (var ac = atr.clips.numItems - 1; ac >= 0; ac--) {
                    var acl = atr.clips[ac];
                    if (Math.abs(N(acl.start) - wantStart) < tpf / 2 && acl.projectItem && acl.projectItem.nodeId === src.nodeId) acl.remove(0, 0);
                }
            }

            var B = clipAt(vt[t], wantStart, tpf);
            if (!B) { W("could not find the placed clip; skipping effects"); continue; }
            var dS = (N(B.start) - wantStart) / tpf, dI = (N(B.inPoint) - wantIn) / tpf, dD = (N(B.end) - N(B.start) - dur) / tpf;
            if (dS || dI || dD) W("placement off by start " + dS + "f, in " + dI + "f, length " + dD + "f");

            // add effects in the same order
            var qeTrack = qeSeq.getVideoTrackAt(t);
            var qeB = qeClipAt(qeTrack, N(B.start) / TPS);
            if (!qeB) { W("QE could not find the clip; effects not added"); continue; }
            // QE inserts each new effect at the top of the list, so add them last-to-first
            for (ci = A.components.numItems - 1; ci >= 2; ci--) qeB.addVideoEffect(effects[A.components[ci].displayName]);
            B = clipAt(vt[t], wantStart, tpf);   // refresh component list

            // copy params + keys
            var keyShift = (N(B.start) - N(B.inPoint)) - (N(A.start) - N(A.inPoint)) - shift; // media-time offset
            for (ci = 0; ci < A.components.numItems; ci++) {
                var cA = A.components[ci], cB = B.components[ci];
                if (!cB || cB.displayName !== cA.displayName) { W("component mismatch at " + ci + ": " + cA.displayName); continue; }
                var nKeys = 0, failed = [];
                for (var p = 0; p < cA.properties.numItems; p++) {
                    var pA = cA.properties[p], pB = cB.properties[p];
                    try {
                        if (pA.isTimeVarying()) {
                            pB.setTimeVarying(true);
                            var keys = pA.getKeys();
                            for (var kk = 0; kk < keys.length; kk++) {
                                var kt = mkT(N(keys[kk]) - keyShift);
                                pB.addKey(kt);
                                pB.setValueAtKey(kt, pA.getValueAtKey(keys[kk]), true);
                                nKeys++;
                            }
                        } else {
                            var v = pA.getValue();
                            if (v !== undefined && v !== null) pB.setValue(v, true);
                        }
                    } catch (e) { failed.push((pA.displayName || "#" + p) + " (" + e + ")"); }
                }
                say("    " + cA.displayName + ": " + nKeys + " keys" + (failed.length ? ", FAILED: " + failed.join("; ") : ""));
                if (failed.length) warn++;
            }
        }
        // restore audio locks + verify audio untouched
        at = seq.audioTracks;
        for (a0 = at.numTracks - 1; a0 >= CFG.keepAudioTracks; a0--)
            if (at[a0].clips.numItems === 0) qeSeq.removeAudioTrack(a0);
            else W("A" + (a0 + 1) + " still has clips; not removed");
        at = seq.audioTracks;
        for (a0 = 0; a0 < CFG.keepAudioTracks; a0++) at[a0].setLocked(audioLock[a0] ? 1 : 0);
        var audioChanged = [];
        for (a0 = 0; a0 < CFG.keepAudioTracks; a0++) if (sig(at[a0]) !== audioSig[a0]) audioChanged.push("A" + (a0 + 1));
        say("Audio tracks: " + at.numTracks);
        if (audioChanged.length) W("AUDIO CHANGED on " + audioChanged.join(", ") + ": check the lecture audio and undo if needed!");
        else say("Audio tracks unchanged");
        say(warn ? "Done with " + warn + " warning(s)." : "Done, no warnings.");
    } catch (err) {
        say("ERROR: " + err + (err.line ? " (line " + err.line + ")" : ""));
        try { if (audioLock && audioLock.length) for (var r = 0; r < at.numTracks; r++) at[r].setLocked(audioLock[r] ? 1 : 0); } catch (e) {}
    }
    var f = new File(new File($.fileName).parent.parent.fsName + "/inspection/04_build_result.txt");
    f.encoding = "UTF-8"; f.lineFeed = "Unix"; f.open("w"); f.write(out.join("\n") + "\n"); f.close();
    return out.join("\n");
})();
