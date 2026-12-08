/*
 * 01_inspect_timeline.jsx  —  READ-ONLY
 * Dumps the active Premiere Pro sequence (tracks, clips, nests, effects,
 * keyframes) and the project bin tree to inspection/timeline_dump.json.
 * Makes NO changes to the project.
 *
 * Run: VS Code + Adobe ExtendScript Debugger, target "Adobe Premiere Pro 2026".
 */

var TICKS_PER_SEC = 254016000000;

// ---------- minimal JSON serializer (ExtendScript has no JSON) ----------
function esc(s) {
    return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')
        .replace(/[\u0000-\u001f]/g, function (c) { return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); });
}
function toJSON(v, ind) {
    ind = ind || "";
    var nx = ind + "  ", i, out;
    if (v === null || v === undefined) return "null";
    var t = typeof v;
    if (t === "number") return isFinite(v) ? String(v) : "null";
    if (t === "boolean") return v ? "true" : "false";
    if (t === "string") return '"' + esc(v) + '"';
    if (v instanceof Array) {
        if (!v.length) return "[]";
        out = [];
        for (i = 0; i < v.length; i++) out.push(nx + toJSON(v[i], nx));
        return "[\n" + out.join(",\n") + "\n" + ind + "]";
    }
    out = [];
    for (var k in v) if (v.hasOwnProperty(k)) out.push(nx + '"' + esc(k) + '": ' + toJSON(v[k], nx));
    return out.length ? "{\n" + out.join(",\n") + "\n" + ind + "}" : "{}";
}

// ---------- helpers ----------
function tm(t) {
    if (!t) return null;
    try { return { sec: t.seconds, ticks: String(t.ticks) }; } catch (e) { return null; }
}
function safeVal(v) {
    if (v === null || v === undefined) return null;
    var t = typeof v;
    if (t === "number" || t === "string" || t === "boolean") return v;
    if (v instanceof Array) { var a = []; for (var i = 0; i < v.length; i++) a.push(safeVal(v[i])); return a; }
    try { return String(v); } catch (e) { return "<unreadable>"; }
}

function dumpComponents(clip) {
    var comps = [];
    if (!clip.components) return comps;
    for (var c = 0; c < clip.components.numItems; c++) {
        var comp = clip.components[c];
        var cObj = { displayName: comp.displayName, matchName: comp.matchName, params: [] };
        for (var p = 0; p < comp.properties.numItems; p++) {
            var prm = comp.properties[p];
            var pObj = { displayName: prm.displayName };
            try { pObj.timeVarying = prm.isTimeVarying(); } catch (e) {}
            if (pObj.timeVarying) {
                pObj.keys = [];
                try {
                    var keys = prm.getKeys();
                    for (var k = 0; keys && k < keys.length; k++) {
                        var kObj = { time: tm(keys[k]) };
                        try { kObj.value = safeVal(prm.getValueAtKey(keys[k])); } catch (e) {}
                        pObj.keys.push(kObj);
                    }
                } catch (e) { pObj.keyError = String(e); }
            } else {
                try { pObj.value = safeVal(prm.getValue()); } catch (e) {}
            }
            cObj.params.push(pObj);
        }
        comps.push(cObj);
    }
    return comps;
}

function dumpClip(clip, withEffects) {
    var o = {
        name: clip.name,
        start: tm(clip.start), end: tm(clip.end),
        inPoint: tm(clip.inPoint), outPoint: tm(clip.outPoint),
        duration: tm(clip.duration),
        nodeId: clip.nodeId
    };
    try { o.mediaType = clip.mediaType; } catch (e) {}
    try { o.isAdjustmentLayer = clip.isAdjustmentLayer(); } catch (e) {}
    try { o.disabled = clip.disabled; } catch (e) {}
    if (clip.projectItem) {
        var pi = clip.projectItem;
        o.projectItem = { name: pi.name, nodeId: pi.nodeId, treePath: pi.treePath };
        try { o.projectItem.isSequence = pi.isSequence(); } catch (e) {}
    }
    if (withEffects) o.components = dumpComponents(clip);
    return o;
}

function dumpTracks(tracks, withEffects) {
    var out = [];
    for (var t = 0; t < tracks.numTracks; t++) {
        var tr = tracks[t];
        var tObj = { index: t, name: tr.name, clipCount: tr.clips.numItems, clips: [] };
        try { tObj.muted = tr.isMuted(); } catch (e) {}
        try { tObj.locked = tr.isLocked(); } catch (e) {}
        for (var c = 0; c < tr.clips.numItems; c++) tObj.clips.push(dumpClip(tr.clips[c], withEffects));
        out.push(tObj);
    }
    return out;
}

function dumpBins(item, depth) {
    var o = { name: item.name, type: item.type, nodeId: item.nodeId };
    try { o.isSequence = item.isSequence ? item.isSequence() : false; } catch (e) {}
    if (item.children && item.children.numItems && depth < 12) {
        o.children = [];
        for (var i = 0; i < item.children.numItems; i++) o.children.push(dumpBins(item.children[i], depth + 1));
    }
    return o;
}

// ---------- main ----------
(function () {
    var seq = app.project.activeSequence;
    if (!seq) { alert("No active sequence. Open the timeline and try again."); return; }

    var dump = {
        generated: new Date().toString(),
        premiereVersion: app.version,
        projectPath: app.project.path,
        sequence: {
            name: seq.name,
            sequenceID: seq.sequenceID,
            timebaseTicksPerFrame: String(seq.timebase),
            fps: TICKS_PER_SEC / Number(seq.timebase),
            frameSize: { w: seq.frameSizeHorizontal, h: seq.frameSizeVertical },
            playhead: tm(seq.getPlayerPosition()),
            end: String(seq.end)
        },
        // V1 lecture clips are listed without effects to keep the file small
        videoTracks: [],
        audioTracks: dumpTracks(seq.audioTracks, false),
        bins: dumpBins(app.project.rootItem, 0)
    };
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var one = { numTracks: 1 }; one[0] = seq.videoTracks[t];
        var tr = dumpTracks(one, t !== 0)[0]; tr.index = t;
        dump.videoTracks.push(tr);
    }

    var dir = new Folder(new File($.fileName).parent.parent.fsName + "/inspection");
    if (!dir.exists) dir.create();
    var f = new File(dir.fsName + "/timeline_dump.json");
    f.encoding = "UTF-8"; f.lineFeed = "Unix";
    f.open("w"); f.write(toJSON(dump)); f.close();
    $.writeln("Wrote " + f.fsName);
    return f.fsName;
})();
