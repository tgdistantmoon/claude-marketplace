// br_organize.jsx -> clone the stringout (CFG.seq) as "B-Roll - Organized" and regroup it into sections with timed sequence markers.
// $.global.__ORG = {name:"B-Roll - Organized", sections:[["Named Book Covers",[v1StartTicks,...]], ...]}  (ticks = V1 starts in the ORIGINAL stringout)
// Every V1 clip must be listed exactly once (put leftovers under "Not Sure"). Each V1 clip moves with the V2 nest(s) above it.
// Clips are moved with QE (DOM trackItem.move leaves Premiere's track order stale): stage everything +H to the right, then move each group
// into its slot, gapless, in section order. Audio is removed (not needed). The original stringout is not touched.
var O = $.global.__ORG, log = [];
if (brSeq(P, O.name)) throw new Error(O.name + " already exists; rename or delete it first");
var v1 = sorted(S.videoTracks[0]), byStart = {}; for (var i = 0; i < v1.length; i++) byStart[tk(v1[i].start.ticks)] = v1[i];
var seen = {}, order = []; for (var s = 0; s < O.sections.length; s++) for (var k = 0; k < O.sections[s][1].length; k++) { var x = O.sections[s][1][k];
  if (!byStart[x]) throw new Error("no V1 clip starts at " + x); if (seen[x]) throw new Error("listed twice: " + byStart[x].name); seen[x] = 1; order.push([s, x]); }
for (var i = 0; i < v1.length; i++) if (!seen[tk(v1[i].start.ticks)]) throw new Error("not in any section: " + v1[i].name + " @" + v1[i].start.seconds.toFixed(2));
// V2 nests per V1 clip (original times)
var v2 = S.videoTracks.numTracks > 1 ? sorted(S.videoTracks[1]) : [], kids = {};
for (var i = 0; i < v2.length; i++) { var a = tk(v2[i].start.ticks), hit = null; for (var j = 0; j < v1.length; j++) if (a >= tk(v1[j].start.ticks) && a < tk(v1[j].end.ticks)) hit = tk(v1[j].start.ticks);
  if (hit == null) throw new Error("V2 clip " + v2[i].name + " is not over a V1 clip"); (kids[hit] = kids[hit] || []).push(a); }
// clone + rename
var before = {}; for (var j = 0; j < P.sequences.numSequences; j++) before[P.sequences[j].sequenceID] = 1;
S.clone(); var N = null; for (var j = 0; j < P.sequences.numSequences; j++) if (!before[P.sequences[j].sequenceID]) N = P.sequences[j];
if (!N) throw new Error("clone failed"); N.name = O.name; P.openSequence(N.sequenceID); S = N; _ST = null;
app.enableQE(); var q = qe.project.getActiveSequence(); if (q.name != O.name) throw new Error("QE active is " + q.name);
for (var t = 0; t < N.audioTracks.numTracks; t++) for (var i = N.audioTracks[t].clips.numItems - 1; i >= 0; i--) N.audioTracks[t].clips[i].remove(false, false);
var TB = tk(N.timebase), H = (Math.ceil(tk(N.end) / TB) + Math.round(60 * 254016000000 / TB)) * TB;   // stage offset: past the end + ~1 min, whole frames
function qList(ti) { var tr = q.getVideoTrackAt(ti), a = []; for (var i = 0; i < tr.numItems; i++) { var it = tr.getItemAt(i); if (it.type != "Empty") a.push(it); } return a; }
function qAt(ti, ticks) { var a = qList(ti); for (var i = 0; i < a.length; i++) if (Math.abs(tk(a[i].start.ticks) - ticks) < TB / 2) return a[i]; return null; }
function qMove(ti, ticks, d, label) { var it = qAt(ti, ticks); if (!it) throw new Error("QE item not found V" + (ti + 1) + " @" + ticks + " " + label); if (d) it.move(tcOffset(N, d)); }
// stage: right to left so nothing collides
for (var ti = 0; ti < 2 && ti < N.videoTracks.numTracks; ti++) { var a = qList(ti); for (var i = a.length - 1; i >= 0; i--) qMove(ti, tk(a[i].start.ticks), H, "stage"); }
// place
var cur = 0, secStart = [], secEnd = [];
for (var k = 0; k < order.length; k++) { var s = order[k][0], x = order[k][1], c = byStart[x], len = tk(c.end.ticks) - x, d = cur - x - H;
  if (secStart[s] == null) secStart[s] = cur;
  qMove(0, x + H, d, c.name); var ks = kids[x] || []; for (var j = 0; j < ks.length; j++) qMove(1, ks[j] + H, d, "nest over " + c.name);
  cur += len; secEnd[s] = cur; }
// verify order, gaps and end
var bad = []; for (var ti = 0; ti < 2 && ti < N.videoTracks.numTracks; ti++) { var a = qList(ti); for (var i = 1; i < a.length; i++) if (tk(a[i].start.ticks) < tk(a[i - 1].start.ticks)) bad.push("QE V" + (ti + 1) + " out of order at " + a[i].name);
  for (var i = 0; i < a.length; i++) if (tk(a[i].start.ticks) >= H) bad.push("left in staging: " + a[i].name); }
var n1 = sorted(N.videoTracks[0]); for (var i = 0; i < n1.length; i++) { var want = i ? tk(n1[i - 1].end.ticks) : 0; if (Math.abs(tk(n1[i].start.ticks) - want) > TB / 2) bad.push("gap/overlap before " + n1[i].name); }
// markers
for (var s = 0; s < O.sections.length; s++) { if (secStart[s] == null) { log.push("empty section skipped: " + O.sections[s][0]); continue; }
  var m = N.markers.createMarker(T(secStart[s]).seconds); m.name = O.sections[s][0]; m.end = T(secEnd[s]).seconds;
  log.push(O.sections[s][0] + ": " + T(secStart[s]).seconds.toFixed(2) + "-" + T(secEnd[s]).seconds.toFixed(2) + " (" + O.sections[s][1].length + " shots)"); }
log.push("V1=" + N.videoTracks[0].clips.numItems + " V2=" + (N.videoTracks.numTracks > 1 ? N.videoTracks[1].clips.numItems : 0) + " end " + T(tk(N.end)).seconds.toFixed(2) + " (expected " + T(cur).seconds.toFixed(2) + ") audio " + audioCounts(N));
log.push(bad.length ? "PROBLEMS:\n" + bad.join("\n") : "verified: QE order sorted, no gaps, nothing left in staging");
log.join("\n");
