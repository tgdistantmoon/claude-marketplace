/* 87_tidy_root_bins.jsx — ARGS {plan:[{to:"Bin/Sub", names:[...] }], dryRun}
   Moves LOOSE ROOT items (not bins) by exact name into the bin path `to` (made under the root if missing; when two bins share
   a name, the one holding more items is used). Move only: nothing is deleted or renamed. Prints every move (keep it as the undo log). */
(function () {
    var a = ARGS, r = app.project.rootItem, o = [];
    function child(b, name) { var best = null; for (var i = 0; i < b.children.numItems; i++) { var c = b.children[i]; if (c.type === ProjectItemType.BIN && c.name === name && (!best || c.children.numItems > best.children.numItems)) best = c; } return best; }
    function binPath(p) { var b = r, parts = p.split("/"); for (var i = 0; i < parts.length; i++) { var c = child(b, parts[i]); if (!c) { if (a.dryRun) return null; c = b.createBin(parts[i]); } b = c; } return b; }
    for (var n = 0; n < a.plan.length; n++) {
        var st = a.plan[n], dest = binPath(st.to);
        for (var k = 0; k < st.names.length; k++) {
            var hits = [];
            for (var i = 0; i < r.children.numItems; i++) { var c = r.children[i]; if (c.type !== ProjectItemType.BIN && c.name === st.names[k]) hits.push(c); }
            if (!hits.length) { o.push("not at root: " + st.names[k]); continue; }
            for (var h = 0; h < hits.length; h++) { if (!a.dryRun) hits[h].moveBin(dest); o.push((a.dryRun ? "would move " : "moved ") + st.names[k] + " -> " + st.to); }
        }
    }
    var left = []; for (i = 0; i < r.children.numItems; i++) if (r.children[i].type !== ProjectItemType.BIN) left.push(r.children[i].name);
    o.push("loose at root after: " + left.length + (left.length ? " (" + left.join(", ") + ")" : ""));
    return o.join("\n");
})();
