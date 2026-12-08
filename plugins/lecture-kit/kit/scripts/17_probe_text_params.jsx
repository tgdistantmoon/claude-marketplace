/* 17_probe_text_params.jsx — READ-ONLY. ARGS {name, track, idx}: dumps every param (type + value) of every component
   of one graphic clip inside a nest, plus its getMGTComponent() params. */
(function () {
    var seq = null;
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name === ARGS.name) seq = app.project.sequences[i];
    var cl = seq.videoTracks[ARGS.track].clips[ARGS.idx || 0], o = [];
    function dump(comp, label) {
        o.push("[" + label + "] " + comp.displayName + " (" + comp.matchName + ")");
        for (var p = 0; p < comp.properties.numItems; p++) {
            var prm = comp.properties[p], v, ty;
            try { v = prm.getValue(); ty = typeof v; } catch (e) { v = "<err " + e + ">"; ty = "err"; }
            var s = (v instanceof Array) ? "[" + v.join(",") + "]" : String(v);
            o.push("   " + p + " '" + prm.displayName + "' (" + ty + (ty === "string" ? " len " + s.length : "") + ") = " + s.substr(0, 1500).replace(/[\u0000-\u001f]/g, "·"));
        }
    }
    for (var k = 0; k < cl.components.numItems; k++) dump(cl.components[k], "comp " + k);
    try { var m = cl.getMGTComponent(); if (m) dump(m, "MGT"); else o.push("getMGTComponent: null"); } catch (e) { o.push("getMGTComponent error: " + e); }
    return o.join("\n");
})();
