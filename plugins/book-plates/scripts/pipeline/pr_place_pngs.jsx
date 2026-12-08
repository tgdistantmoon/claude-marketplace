// Import BC_Exports/<lesson>/*.png into 04_VFX/BC_Exports <lesson> (first 04_VFX bin), then for every nest on the book track put
// "<nest>.png" (or the highest _vNN version) on V2 from 0 to the end of V1 at Multiply (17/4). Skips reused "_N" copies and nests whose V2 isn't empty.
var vfx = prBin(P.rootItem, "04_VFX", false) || P.rootItem, bin = prBin(vfx, "BC_Exports " + C.lesson, true), out = [];
var E = (C.vfx || $.global.__VFX) + "/BC_Exports/" + C.lesson + "/";
var f = new Folder(E).getFiles("*.png"), have = {}, todo = []; for (var i = 0; i < bin.children.numItems; i++) have[bin.children[i].name] = 1;
for (var i = 0; i < f.length; i++) { var n = decodeURI(f[i].name); if (!have[n]) todo.push(f[i].fsName); }
if (todo.length) P.importFiles(todo, true, bin, false); out.push("imported " + todo.length + ", bin has " + bin.children.numItems);
function png(nm) { var best = null, bv = 0; for (var i = 0; i < bin.children.numItems; i++) { var n = bin.children[i].name, m;
  if (n == nm + ".png" && bv < 1) { best = bin.children[i]; bv = 1; } else if ((m = n.match(new RegExp("^" + nm + "_v(\\d+)\\.png$"))) && +m[1] > bv) { best = bin.children[i]; bv = +m[1]; } } return best; }
var done = {}; for (var i = 0; i < BOOK.clips.numItems; i++) { var c = BOOK.clips[i]; if (!c.projectItem) continue; var nm = c.projectItem.name, nid = c.projectItem.nodeId; if (done[nid]) continue; done[nid] = 1;
  if (/^(BC_\d+|BC\dA)_\d+$/.test(nm)) { out.push(nm + ": reused copy, left as is"); continue; }
  var q = null; for (var k = 0; k < P.sequences.numSequences; k++) if (P.sequences[k].projectItem && P.sequences[k].projectItem.nodeId == nid) q = P.sequences[k];
  var pi = png(nm); if (!q || !pi) { out.push(nm + ": MISSING seq/png"); continue; }
  var v1 = q.videoTracks[0], endT = 0; for (var j = 0; j < v1.clips.numItems; j++) if (v1.clips[j].end.seconds > endT) endT = v1.clips[j].end.seconds;
  if (q.videoTracks.numTracks < 2) { P.openSequence(q.sequenceID); app.enableQE(); qe.project.getActiveSequence().addTracks(1, 1, 0); }
  var v2 = q.videoTracks[1]; if (v2.clips.numItems) { out.push(nm + ": V2 NOT EMPTY (" + v2.clips[0].name + ")"); continue; }
  var aB = audioCounts(q); v2.overwriteClip(pi, 0); var it = null; for (var j = 0; j < v2.clips.numItems; j++) if (v2.clips[j].projectItem.nodeId == pi.nodeId) it = v2.clips[j];
  var e = new Time(); e.seconds = endT; it.end = e; var op = null; for (var k = 0; k < it.components.numItems; k++) if (it.components[k].displayName == "Opacity") op = it.components[k];
  op.properties[1].setValue(17, true); op.properties[2].setValue(4, true);
  out.push(nm + ": V2 " + pi.name + " 0-" + it.end.seconds.toFixed(2) + " blend=" + op.properties[1].getValue() + "/" + op.properties[2].getValue() + " audio " + aB + "->" + audioCounts(q)); }
P.openSequence(M.sequenceID); out.join("\n");
