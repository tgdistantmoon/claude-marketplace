/*
 * 02_prep_new_overlay.jsx
 * Prepares a new overlay stack in the active sequence:
 *   1. Finds the first overlay stack (tracks V6–V10).
 *   2. Duplicates its Text and Background Plate nests, renames them
 *      ("Text - L2 02", "Background Plate - L2 02") and files them in
 *      TEXT OVERLAYS/TEXT and TEXT OVERLAYS/BG.
 *   3. Puts the playhead GAP_SECONDS after the end of the first stack,
 *      targets only V6, and selects the first stack's clips
 *      so you can press Cmd+C, Cmd+V.
 * Writes a log to inspection/02_prep_result.json.
 */

var CFG = {
    lecture: 2,
    overlay: 2,
    gapSeconds: 20,
    firstTrack: 5,               // V6 (0-based index)
    lastTrack: 9,                // V10
    textPrefix: "Text - ",
    bgPrefix: "Background Plate - ",
    textBinPath: ["TEXT OVERLAYS", "TEXT"],
    bgBinPath: ["TEXT OVERLAYS", "BG"],
    reuseExisting: false,         // true = if both nests already exist, use them as-is
    nestsOnly: false              // true = only duplicate/rename/bin the nests (make_overlay.sh uses this)
};
if (typeof ARGS !== "undefined" && ARGS) for (var argKey in ARGS) CFG[argKey] = ARGS[argKey];

// ---------------------------------------------------------------------
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function T(ticksStr) { return Number(ticksStr); }   // tick math fits in a double for our ranges

function findChild(parent, name, type) {
    for (var i = 0; i < parent.children.numItems; i++) {
        var c = parent.children[i];
        if (c.name === name && (type === undefined || c.type === type)) return c;
    }
    return null;
}
function findBin(path) {
    var node = app.project.rootItem;
    for (var i = 0; i < path.length; i++) {
        node = findChild(node, path[i], ProjectItemType.BIN);
        if (!node) throw new Error("Bin not found: " + path.slice(0, i + 1).join("/"));
    }
    return node;
}
function anyItemNamed(node, name) {
    for (var i = 0; i < node.children.numItems; i++) {
        var c = node.children[i];
        if (c.name === name) return true;
        if (c.type === ProjectItemType.BIN && anyItemNamed(c, name)) return true;
    }
    return false;
}
function seqForItem(item) {
    for (var i = 0; i < app.project.sequences.numSequences; i++) {
        var s = app.project.sequences[i];
        if (s.projectItem && s.projectItem.nodeId === item.nodeId) return s;
    }
    return null;
}
function cloneNest(srcItem, newName, bin) {
    var src = seqForItem(srcItem);
    if (!src) throw new Error("No sequence for nest: " + srcItem.name);
    var before = {};
    for (var i = 0; i < app.project.sequences.numSequences; i++) before[app.project.sequences[i].sequenceID] = true;
    src.clone();
    var made = null;
    for (var j = 0; j < app.project.sequences.numSequences; j++) {
        var s = app.project.sequences[j];
        if (!before[s.sequenceID]) { made = s; break; }
    }
    if (!made) throw new Error("Clone failed for: " + srcItem.name);
    made.name = newName;
    made.projectItem.moveBin(bin);
    return made;
}

// ---------------------------------------------------------------------
(function main() {
    var log = { steps: [] };
    function note(s) { log.steps.push(s); $.writeln(s); }

    try {
        var seq = app.project.activeSequence;
        if (!seq) throw new Error("No active sequence.");
        var tpf = T(seq.timebase);
        var vt = seq.videoTracks;

        // 1. First stack = first clip on each overlay track
        var stack = [], stackStart = Infinity, stackEnd = 0, textItem = null, bgItem = null;
        for (var t = CFG.firstTrack; t <= CFG.lastTrack; t++) {
            if (vt[t].clips.numItems < 1) throw new Error("Track V" + (t + 1) + " is empty; expected part of the overlay stack.");
            var c = vt[t].clips[0];
            if (CFG.templateFrame !== undefined) {           // use the parked template stack
                c = null;
                for (var j = 0; j < vt[t].clips.numItems; j++) {
                    var sf = Number(vt[t].clips[j].start.ticks) / tpf;
                    if (sf >= CFG.templateFrame && sf <= CFG.templateFrame + 400) { c = vt[t].clips[j]; break; }
                }
                if (!c) throw new Error("No template clip on V" + (t + 1) + " near frame " + CFG.templateFrame);
            }
            stack.push(c);
            stackStart = Math.min(stackStart, T(c.start.ticks));
            stackEnd = Math.max(stackEnd, T(c.end.ticks));
            var p = c.projectItem ? c.projectItem.treePath : "";
            if (p.indexOf("\\TEXT OVERLAYS\\TEXT\\") >= 0) textItem = textItem || c.projectItem;
            if (p.indexOf("\\TEXT OVERLAYS\\BG\\") >= 0) bgItem = bgItem || c.projectItem;
        }
        if (!textItem || !bgItem) throw new Error("Could not identify the Text and Background Plate nests in V6–V10.");
        note("First stack: frames " + stackStart / tpf + "–" + stackEnd / tpf + " | text nest '" + textItem.name + "' | bg nest '" + bgItem.name + "'");

        // 2. Target position + collision check
        var gapFrames = Math.round(CFG.gapSeconds * TICKS_PER_SEC() / tpf);
        var target = stackEnd + gapFrames * tpf;
        var stackLen = stackEnd - stackStart;
        for (t = CFG.firstTrack; t <= CFG.lastTrack && !CFG.nestsOnly; t++) {
            for (var k = 0; k < vt[t].clips.numItems; k++) {
                var cl = vt[t].clips[k];
                if (T(cl.start.ticks) < target + stackLen && T(cl.end.ticks) > target)
                    throw new Error("V" + (t + 1) + " already has '" + cl.name + "' in the target range. Nothing was changed.");
            }
        }

        // 3. Duplicate + rename + bin
        var suffix = "L" + CFG.lecture + " " + pad2(CFG.overlay);
        var textName = CFG.textPrefix + suffix, bgName = CFG.bgPrefix + suffix;
        var haveText = anyItemNamed(app.project.rootItem, textName), haveBg = anyItemNamed(app.project.rootItem, bgName);
        if (haveText && haveBg && CFG.reuseExisting) { note("Reusing existing '" + textName + "' and '" + bgName + "'"); log.ok = true; log.textName = textName; log.bgName = bgName; throw "NESTS_ONLY_DONE"; }
        if (haveText) throw new Error("'" + textName + "' already exists. Nothing was changed.");
        if (haveBg) throw new Error("'" + bgName + "' already exists. Nothing was changed.");
        var textBin = findBin(CFG.textBinPath), bgBin = findBin(CFG.bgBinPath);

        var mainId = seq.sequenceID;
        var newText = cloneNest(textItem, textName, textBin);
        note("Created '" + textName + "' in " + CFG.textBinPath.join("/"));
        var newBg = cloneNest(bgItem, bgName, bgBin);
        note("Created '" + bgName + "' in " + CFG.bgBinPath.join("/"));

        // make sure the lecture timeline is still the active one
        if (app.project.activeSequence.sequenceID !== mainId) app.project.openSequence(mainId);
        seq = app.project.activeSequence; vt = seq.videoTracks;

        // 4. Playhead, track targeting, selection
        if (CFG.nestsOnly) { log.ok = true; log.textName = textName; log.bgName = bgName; throw "NESTS_ONLY_DONE"; }
        seq.setPlayerPosition(String(target));
        note("Playhead set to frame " + target / tpf + " (" + (target / TICKS_PER_SEC()).toFixed(3) + "s)");
        try {
            for (t = 0; t < vt.numTracks; t++) vt[t].setTargeted(t === CFG.firstTrack, true);
            for (t = 0; t < seq.audioTracks.numTracks; t++) seq.audioTracks[t].setTargeted(false, true);
            note("Targeted V" + (CFG.firstTrack + 1) + " only");
        } catch (e) { note("Could not set track targeting automatically: target V6 only by hand. (" + e + ")"); }
        try {
            var sel = seq.getSelection();
            for (var s = 0; sel && s < sel.length; s++) sel[s].setSelected(false, true);
            for (s = 0; s < stack.length; s++) seq.videoTracks[CFG.firstTrack + s].clips[0].setSelected(true, true);
            note("Selected the first stack's " + stack.length + " clips");
        } catch (e) { note("Could not select clips automatically: select V6–V10 of the first overlay by hand. (" + e + ")"); }

        log.ok = true;
        log.targetTicks = String(target);
        log.stackStartTicks = String(stackStart);
        log.textName = textName; log.bgName = bgName;
    } catch (err) {
        if (err !== "NESTS_ONLY_DONE") { log.ok = false; log.error = String(err); $.writeln("ERROR: " + err); }
    }

    var f = new File(new File($.fileName).parent.parent.fsName + "/inspection/02_prep_result.json");
    f.encoding = "UTF-8"; f.lineFeed = "Unix"; f.open("w");
    function q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }
    var parts = [];
    for (var key in log) if (log.hasOwnProperty(key)) {
        var v = log[key], out;
        if (v instanceof Array) { var a = []; for (var i = 0; i < v.length; i++) a.push(q(v[i])); out = "[" + a.join(", ") + "]"; }
        else out = typeof v === "string" ? q(v) : String(v);
        parts.push("  " + q(key) + ": " + out);
    }
    f.write("{\n" + parts.join(",\n") + "\n}\n"); f.close();
})();

function TICKS_PER_SEC() { return 254016000000; }
