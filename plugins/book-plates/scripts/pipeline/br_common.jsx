// B-Roll master setup helpers ("Begin B-Roll Master Setup"). Loaded by br.sh before each br_*.jsx.
// $.global.__CFG = {proj:"<part of project name>", seq:"<stringout sequence name>", out:"/abs/scratch/"}
var C = $.global.__CFG;
function brProj(pn) { for (var i = 0; i < app.projects.numProjects; i++) if (app.projects[i].name.indexOf(pn) >= 0) return app.projects[i]; return null; }
function brSeq(p, sn) { var r = null; for (var j = 0; j < p.sequences.numSequences; j++) if (p.sequences[j].name == sn) r = p.sequences[j]; return r; }
function brSeqCount(p, sn) { var n = 0; for (var j = 0; j < p.sequences.numSequences; j++) if (p.sequences[j].name == sn) n++; return n; }
function brBin(parent, name, create) { for (var i = 0; i < parent.children.numItems; i++) if (parent.children[i].name == name && parent.children[i].type == 2) return parent.children[i];
  if (!create) return null; parent.createBin(name); return brBin(parent, name, false); }
function brBinPath(p, path) { var b = p.rootItem, a = path.split("/"); for (var i = 0; i < a.length; i++) b = brBin(b, a[i], true); return b; }
var P = brProj(C.proj); if (!P) throw new Error("project not found: " + C.proj);
var S = C.seq ? brSeq(P, C.seq) : null; if (C.seq && !S) throw new Error("sequence not found: " + C.seq);
if (S) P.openSequence(S.sequenceID);
function tk(x) { return Number(x); }                       // ticks string -> number (fits in a double for any sane length)
function T(ticks) { var t = new Time(); t.ticks = String(Math.round(ticks)); return t; }
function sorted(track) { var a = []; for (var i = 0; i < track.clips.numItems; i++) a.push(track.clips[i]);
  a.sort(function (x, y) { return tk(x.start.ticks) - tk(y.start.ticks); }); return a; }   // DOM order is not time order after edits
function hasLumetri(c) { for (var k = 0; k < c.components.numItems; k++) if (c.components[k].displayName.indexOf("Lumetri") >= 0) return true; return false; }
function audioCounts(s) { var a = []; for (var i = 0; i < s.audioTracks.numTracks; i++) a.push(s.audioTracks[i].clips.numItems); return a.join(","); }
function audioSnap(s) { var o = {}; for (var t = 0; t < s.audioTracks.numTracks; t++) for (var i = 0; i < s.audioTracks[t].clips.numItems; i++) { var x = s.audioTracks[t].clips[i]; o[t + "|" + x.start.ticks + "|" + x.name] = 1; } return o; }
function dropNewAudio(s, snap, log) { for (var t = 0; t < s.audioTracks.numTracks; t++) for (var i = s.audioTracks[t].clips.numItems - 1; i >= 0; i--) { var x = s.audioTracks[t].clips[i];
  if (!snap[t + "|" + x.start.ticks + "|" + x.name]) { log.push("removed dropped audio A" + (t + 1) + " " + x.name); x.remove(false, false); } } }
function motionProps(c) { var o = {}; for (var k = 0; k < c.components.numItems; k++) { var cp = c.components[k]; if (cp.displayName != "Motion") continue;
  for (var m = 0; m < cp.properties.numItems; m++) o[cp.properties[m].displayName] = cp.properties[m]; } return o; }
// Timecode string for a frame offset (handles 23.976/29.97 DF via Premiere's own formatter). Negative offsets get a leading "-".
var _ST = null; function settings(s) { if (!_ST) _ST = s.getSettings(); return _ST; }
function tcOffset(s, ticks) { var st = settings(s), neg = ticks < 0; var t = T(Math.abs(ticks)); return (neg ? "-" : "") + t.getFormatted(st.videoFrameRate, st.videoDisplayFormat); }
