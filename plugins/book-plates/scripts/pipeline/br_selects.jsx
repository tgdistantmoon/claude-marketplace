// br_selects.jsx -> make "B-Roll - Selects <Lesson>", the pool the Super Duper selects (A4/A5) pick blank nests from.
// $.global.__SELS = {from:"B-Roll - Organized", name:"B-Roll - Selects L01", nestsOnly:true}
//   nestsOnly:true  (first lesson, cloned from Organized): drop the V1 R3D clips and move every V2 nest down to V1 (same time, in/out, Motion),
//                   so later picks can be bumped V1 -> V2 with pr_bump_selects.jsx. Markers come along with the clone.
//   nestsOnly:false (each later lesson, cloned from the previous lesson's Selects): plain clone + rename; earlier picks stay on V2.
var Z = $.global.__SELS, log = [], F = brSeq(P, Z.from); if (!F) throw new Error("no sequence " + Z.from);
if (brSeq(P, Z.name)) throw new Error(Z.name + " already exists");
var before = {}; for (var j = 0; j < P.sequences.numSequences; j++) before[P.sequences[j].sequenceID] = 1;
F.clone(); var N = null; for (var j = 0; j < P.sequences.numSequences; j++) if (!before[P.sequences[j].sequenceID]) N = P.sequences[j];
if (!N) throw new Error("clone failed"); N.name = Z.name; P.openSequence(N.sequenceID);
if (Z.nestsOnly) {
  var V1 = N.videoTracks[0], V2 = N.videoTracks[1], a = sorted(V1);
  for (var i = a.length - 1; i >= 0; i--) a[i].remove(false, false);
  var snap = audioSnap(N), b = sorted(V2);
  for (var k = 0; k < b.length; k++) { var c = b[k], pi = c.projectItem, st = tk(c.start.ticks), en = tk(c.end.ticks), inS = c.inPoint.seconds, outS = c.outPoint.seconds, M = motionProps(c),
      sc = M["Scale"] ? M["Scale"].getValue() : null, ps = M["Position"] ? M["Position"].getValue() : null, nm = c.name;
    pi.setInPoint(inS, 4); pi.setOutPoint(outS, 4); V1.overwriteClip(pi, T(st).seconds); try { pi.clearInPoint(); pi.clearOutPoint(); } catch (e) {}
    var n = null; for (var i = 0; i < V1.clips.numItems; i++) if (Math.abs(tk(V1.clips[i].start.ticks) - st) < tk(N.timebase) / 2) n = V1.clips[i];
    if (!n) { log.push(nm + " NOT PLACED on V1 (left on V2)"); continue; }
    n.end = T(en); var NM = motionProps(n); if (sc != null) NM["Scale"].setValue(sc, 1); if (ps != null) NM["Position"].setValue(ps, 1);
    c.remove(false, false); }
  dropNewAudio(N, snap, log);
}
log.push(Z.name + " from " + Z.from + ": V1=" + N.videoTracks[0].clips.numItems + " V2=" + N.videoTracks[1].clips.numItems + " audio " + audioCounts(N));
log.join("\n");
