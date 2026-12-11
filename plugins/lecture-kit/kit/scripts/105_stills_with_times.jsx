/* 105_stills_with_times.jsx — every still image seen on the active sequence, with its on-screen time,
   following nests (background plates) down to 3 levels. Read-only.
   See PROCESSES.md "Copyright directory sheet (image credits with timecodes)".
   Output lines: startSec \t endSec \t track \t via-nest \t DIS? \t media path */
(function () {
  var top = app.project.activeSequence, o = [];
  var IMG = /\.(jpe?g|png|tiff?|webp|gif|bmp|psd)$/i;
  var byId = {};
  for (var i = 0; i < app.project.sequences.numSequences; i++) {
    var s = app.project.sequences[i]; try { byId[s.projectItem.nodeId] = s; } catch (e) {}
  }
  function sec(t) { return Number(t.seconds); }
  // a..b = window of this sequence's own time that is visible; off = add to get top-level seconds
  function walk(seq, a, b, off, via, depth, trackTop, dis) {
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
      var tr = seq.videoTracks[t];
      for (var c = 0; c < tr.clips.numItems; c++) {
        var cl = tr.clips[c], s0 = Math.max(sec(cl.start), a), s1 = Math.min(sec(cl.end), b);
        if (s1 <= s0) continue;
        var pi = cl.projectItem, p = "", d = dis || cl.disabled;
        var tk = trackTop || ("V" + (t + 1));
        try { if (pi && pi.isSequence && pi.isSequence()) {
          var ns = byId[pi.nodeId];
          if (ns && depth < 3) {
            var inn = sec(cl.inPoint), st = sec(cl.start);
            // nest-time x shows at this-time st + (x - inn)
            walk(ns, inn + (s0 - st), inn + (s1 - st), off + st - inn, via ? via + " > " + ns.name : ns.name, depth + 1, tk, d);
          }
          continue;
        } } catch (e) {}
        try { p = pi.getMediaPath(); } catch (e) {}
        if (!IMG.test(p)) continue;
        o.push([(s0 + off).toFixed(3), (s1 + off).toFixed(3), tk, via || "", d ? "DIS" : "", p].join("\t"));
      }
    }
  }
  walk(top, 0, 1e9, 0, "", 0, "", false);
  return "SEQ\t" + top.name + "\n" + o.join("\n");
})();
