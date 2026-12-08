// br_dump.jsx -> every clip on V1/V2 of the stringout (time order), the sequence settings, and the nest names already in the project
// (so numbering continues: BC_NN / Book Cover_N / LP_NN). Run with BR_JSON=$BP_S/br_dump.json.
var st = settings(S), o = { project: P.name, path: P.path, seq: S.name, w: S.frameSizeHorizontal, h: S.frameSizeVertical, timebase: S.timebase,
  fps: 254016000000 / tk(S.timebase), end: tk(S.end), vtracks: S.videoTracks.numTracks, audio: audioCounts(S), v1: [], v2: [], seqNames: [] };
var a = sorted(S.videoTracks[0]);
for (var i = 0; i < a.length; i++) { var c = a[i], pi = c.projectItem, mp = ""; try { mp = pi.getMediaPath(); } catch (e) {}
  o.v1.push({ i: i, name: c.name, start: tk(c.start.ticks), end: tk(c.end.ticks), s0: c.start.seconds, s1: c.end.seconds, inSec: c.inPoint.seconds,
    media: mp, lumetri: hasLumetri(c), disabled: c.disabled, isSeq: pi ? pi.isSequence() : false }); }
if (S.videoTracks.numTracks > 1) { var b = sorted(S.videoTracks[1]);
  for (var i = 0; i < b.length; i++) o.v2.push({ name: b[i].name, start: tk(b[i].start.ticks), end: tk(b[i].end.ticks), isSeq: b[i].projectItem ? b[i].projectItem.isSequence() : false }); }
for (var j = 0; j < P.sequences.numSequences; j++) o.seqNames.push(P.sequences[j].name);
o;
