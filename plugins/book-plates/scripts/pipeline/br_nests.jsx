// br_nests.jsx -> make a named, video-only nest of each V1 clip and put it on V2 over the clip (keeps Lumetri; the nest holds the R3D).
// $.global.__NESTS = [[v1StartTicks, "BC_01", "Nests/BC Blank Pages", inTicks|null, outTicks|null], ...]
//   in/out (sequence ticks) trim the nest to part of the clip (lightpans: the brightest pass). Default = the whole clip.
// Skips a job if a sequence with that name already exists or V2 is occupied there. Restores track targeting, clears in/out, removes dropped audio.
app.enableQE(); var J = $.global.__NESTS, log = [], a0 = audioCounts(S), snap = audioSnap(S), nA0 = S.audioTracks.numTracks, empty0 = 0;
for (var i = 0; i < nA0; i++) if (!S.audioTracks[i].clips.numItems) empty0++;
if (S.videoTracks.numTracks < 2) { qe.project.getActiveSequence().addTracks(1, 1, 0); log.push("added V2"); }
var tgV = [], tgA = []; for (var i = 0; i < S.videoTracks.numTracks; i++) tgV.push(S.videoTracks[i].isTargeted()); for (var i = 0; i < S.audioTracks.numTracks; i++) tgA.push(S.audioTracks[i].isTargeted());
function v1At(ticks) { var a = sorted(S.videoTracks[0]); for (var i = 0; i < a.length; i++) if (tk(a[i].start.ticks) == ticks) return a[i]; return null; }
function v2Busy(a, b) { var t = S.videoTracks[1]; for (var i = 0; i < t.clips.numItems; i++) { var c = t.clips[i]; if (tk(c.start.ticks) < b && tk(c.end.ticks) > a) return c.name; } return null; }
for (var k = 0; k < J.length; k++) { var st0 = J[k][0], nm = J[k][1], binPath = J[k][2], c = v1At(st0);
  if (!c) { log.push("NO V1 CLIP at " + st0 + " for " + nm); continue; }
  if (brSeq(P, nm)) { log.push("EXISTS (skipped) " + nm); continue; }
  var a = J[k][3] != null ? J[k][3] : tk(c.start.ticks), b = J[k][4] != null ? J[k][4] : tk(c.end.ticks), busy = v2Busy(a, b);
  if (busy) { log.push("V2 BUSY (" + busy + ") skipped " + nm); continue; }
  for (var i = 0; i < S.videoTracks.numTracks; i++) S.videoTracks[i].setTargeted(i == 0, true);
  for (var i = 0; i < S.audioTracks.numTracks; i++) S.audioTracks[i].setTargeted(false, true);
  S.setInPoint(String(a)); S.setOutPoint(String(b));
  var sub = S.createSubsequence(false); if (!sub) { log.push("createSubsequence FAILED " + nm); continue; }
  sub.name = nm; sub.projectItem.moveBin(brBinPath(P, binPath));
  P.openSequence(S.sequenceID);
  var lk = []; for (var i = 0; i < S.audioTracks.numTracks; i++) { lk.push(S.audioTracks[i].isLocked()); S.audioTracks[i].setLocked(1); }   // else the nest's silent audio overwrites A2
  S.videoTracks[1].overwriteClip(sub.projectItem, T(a).seconds);
  for (var i = 0; i < lk.length; i++) S.audioTracks[i].setLocked(lk[i] ? 1 : 0);
  var nv = 0, na = 0, lum = false; for (var t = 0; t < sub.videoTracks.numTracks; t++) { nv += sub.videoTracks[t].clips.numItems; if (sub.videoTracks[t].clips.numItems && hasLumetri(sub.videoTracks[t].clips[0])) lum = true; }
  for (var t = 0; t < sub.audioTracks.numTracks; t++) na += sub.audioTracks[t].clips.numItems;
  var placed = null; for (var i = 0; i < S.videoTracks[1].clips.numItems; i++) { var x = S.videoTracks[1].clips[i]; if (x.name == nm && Math.abs(tk(x.start.ticks) - a) < tk(S.timebase)) placed = x; }
  log.push(nm + " -> " + binPath + " | " + T(a).seconds.toFixed(2) + "-" + T(b).seconds.toFixed(2) + " | nest video " + nv + " audio " + na + (lum ? " Lumetri" : " NO-LUMETRI") +
    (placed ? " | on V2 " + placed.start.seconds.toFixed(2) + "-" + placed.end.seconds.toFixed(2) : " | NOT ON V2")); }
dropNewAudio(S, snap, log);
// Audio tracks are locked during each overwrite (otherwise the nest's silent audio replaces A2), so Premiere adds an empty audio track per nest instead.
if (S.audioTracks.numTracks > nA0) { var added = S.audioTracks.numTracks - nA0;
  if (!empty0) { qe.project.getActiveSequence().removeEmptyAudioTracks(); log.push("removed " + added + " empty audio tracks added by the overwrites"); }
  else log.push("WARNING: " + added + " new empty audio tracks left (the stringout already had empty audio tracks, so they weren't auto-removed)"); }
for (var i = 0; i < tgV.length; i++) S.videoTracks[i].setTargeted(tgV[i], true); for (var i = 0; i < tgA.length && i < S.audioTracks.numTracks; i++) S.audioTracks[i].setTargeted(tgA[i], true);
S.setInPoint(-400000); S.setOutPoint(-400000);
log.push("audio " + a0 + " -> " + audioCounts(S) + "; V1=" + S.videoTracks[0].clips.numItems + " V2=" + S.videoTracks[1].clips.numItems);
log.join("\n");
