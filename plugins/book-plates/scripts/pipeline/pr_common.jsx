// Common Premiere helpers. Set $.global.__CFG = {proj:"L07_MASTER", seq:"HOC_NAR01_L07_PIC-LOCK_1.0", img:9, book:11, lesson:"L07", out:"/abs/scratch/"} first.
var C = $.global.__CFG;
function prProj(pn) { for (var i = 0; i < app.projects.numProjects; i++) if (app.projects[i].name.indexOf(pn) >= 0) return app.projects[i]; return null; }
function prSeq(p, sn) { for (var j = 0; j < p.sequences.numSequences; j++) if (p.sequences[j].name == sn) return p.sequences[j]; return null; }
function prBin(parent, name, create) { for (var i = 0; i < parent.children.numItems; i++) if (parent.children[i].name == name && parent.children[i].type == 2) return parent.children[i];
  if (!create) return null; parent.createBin(name); return prBin(parent, name, false); }
var P = prProj(C.proj), M = prSeq(P, C.seq);
if (!P || !M) throw new Error("project/sequence not found: " + C.proj + " / " + C.seq);
P.openSequence(M.sequenceID);
var IMG = M.videoTracks[C.img - 1], BOOK = M.videoTracks[C.book - 1];
function audioCounts(s) { var a = []; for (var i = 0; i < s.audioTracks.numTracks; i++) a.push(s.audioTracks[i].clips.numItems); return a.join(","); }
function motion(c) { var o = {}; for (var k = 0; k < c.components.numItems; k++) { var cp = c.components[k]; if (cp.displayName != "Motion") continue;
  for (var m = 0; m < cp.properties.numItems; m++) { var pr = cp.properties[m]; if (pr.displayName != "Scale" && pr.displayName != "Position") continue;
    var v = pr.getValue(); o[pr.displayName] = (v.length ? [v[0], v[1]] : v); if (pr.isTimeVarying()) o[pr.displayName + "Keys"] = pr.getKeys().length; } } return o; }
