// $.global.__PLAN = [[startTicks, endTicks, nestName], ...] -> overwrite each nest onto the book track (in point 0, exact V-slot length),
// sets Scale to $.global.__SCALE (default 50, so the whole 8K plate shows in the 4K frame; the user reframes later),
// then delete the silent nest audio the overwrite drops on the audio track with the book track's index. Reports audio before/after.
var TPS = 254016000000, SCALE = ($.global.__SCALE != null ? $.global.__SCALE : 50), log = [], a0 = audioCounts(M);
function nest(n) { for (var j = 0; j < P.sequences.numSequences; j++) if (P.sequences[j].name == n) return P.sequences[j]; return null; }
var AT = M.audioTracks[C.book - 1], aBefore = {}; for (var i = 0; i < AT.clips.numItems; i++) aBefore[AT.clips[i].start.ticks + AT.clips[i].name] = 1;
for (var k = 0; k < $.global.__PLAN.length; k++) { var PL = $.global.__PLAN[k], stT = parseFloat(PL[0]), enT = parseFloat(PL[1]);
  var sq = nest(PL[2]); if (!sq) { log.push("NO NEST " + PL[2]); continue; }
  var pi = sq.projectItem; pi.setInPoint(0, 4); pi.setOutPoint((enT - stT) / TPS, 4);
  var t = new Time(); t.ticks = String(stT); BOOK.overwriteClip(pi, t);
  var c = null; for (var i = 0; i < BOOK.clips.numItems; i++) if (Math.abs(parseFloat(BOOK.clips[i].start.ticks) - stT) < TPS / 100) c = BOOK.clips[i];
  if (!c) { log.push("NOT PLACED " + PL[2]); continue; }
  var e = new Time(); e.ticks = String(enT); c.end = e; try { pi.clearInPoint(); pi.clearOutPoint(); } catch (er) {}
  var sc = null; for (var q = 0; q < c.components.numItems; q++) { var cp = c.components[q]; if (cp.displayName != "Motion") continue;
    for (var m = 0; m < cp.properties.numItems; m++) if (cp.properties[m].displayName == "Scale") { cp.properties[m].setValue(SCALE, 1); sc = cp.properties[m].getValue(); } }
  log.push(PL[2] + " @" + c.start.seconds.toFixed(3) + "-" + c.end.seconds.toFixed(3) + " scale " + sc); }
for (var i = AT.clips.numItems - 1; i >= 0; i--) { var x = AT.clips[i]; if (!aBefore[x.start.ticks + x.name]) { log.push("removed dropped audio " + x.name); x.remove(false, false); } }
log.push("audio before " + a0 + " after " + audioCounts(M)); log.join("\n");
