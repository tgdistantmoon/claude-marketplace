/* 12_probe_api.jsx — READ-ONLY: lists QE track / QE item / TrackItem methods relevant to cutting and moving clips. */
(function () {
    app.enableQE();
    var o = [], q = qe.project.getActiveSequence();
    function names(obj, re) { var r = []; try { var m = obj.reflect.methods; for (var i = 0; i < m.length; i++) if (!re || re.test(m[i].name)) r.push(m[i].name); } catch (e) { r.push("ERR " + e); } return r.join(", "); }
    function props(obj) { var r = []; try { var m = obj.reflect.properties; for (var i = 0; i < m.length; i++) r.push(m[i].name); } catch (e) { r.push("ERR " + e); } return r.join(", "); }
    var qt = q.getVideoTrackAt(6);
    o.push("QE video track methods: " + names(qt));
    var it = null; for (var i = 0; i < qt.numItems; i++) { var x = qt.getItemAt(i); if (x.type !== "Empty") { it = x; break; } }
    if (it) { o.push("QE item methods: " + names(it)); o.push("QE item props: " + props(it)); }
    o.push("QE sequence methods: " + names(q));
    var ti = app.project.activeSequence.videoTracks[6].clips[0];
    o.push("TrackItem methods: " + names(ti));
    return o.join("\n");
})();
