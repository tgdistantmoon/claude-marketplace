// $.global.__JOBS = [[projectFileAbsPath, sequenceObjectUID, newName, nameInSourceProject], ...]  -> imports each nest into C.proj,
// renames it, moves it to 04_NESTS/BC Book Shots, reports V1/V2 contents (V2 blend for reused comps).
var nb = prBin(P.rootItem, "04_NESTS", true), bin = prBin(nb, "BC Book Shots", true), log = [];
for (var k = 0; k < $.global.__JOBS.length; k++) { var J = $.global.__JOBS[k];
  var before = {}; for (var j = 0; j < P.sequences.numSequences; j++) before[P.sequences[j].sequenceID] = 1;
  P.openSequence(M.sequenceID); $.sleep(300);
  if (app.project.path != P.path) { log.push(J[2] + " ABORTED: frontmost project is " + app.project.name + ", not " + P.name); break; }
  var ok = app.project.importSequences(J[0], [J[1]]), s = "";
  for (var j = 0; j < P.sequences.numSequences; j++) { var q = P.sequences[j]; if (before[q.sequenceID]) continue;
    s += q.name + "(v1:" + q.videoTracks[0].clips.numItems + ",v2:" + (q.videoTracks.numTracks > 1 ? q.videoTracks[1].clips.numItems : "-") + ",len:" + (q.end / 254016000000).toFixed(2) + ")";
    if (q.name == J[3]) { q.name = J[2]; q.projectItem.moveBin(bin);
      if (q.videoTracks.numTracks > 1 && q.videoTracks[1].clips.numItems) { var c = q.videoTracks[1].clips[0], op = c.components[0]; s += " V2=" + c.name + " blend=" + op.properties[1].getValue() + "/" + op.properties[2].getValue(); } } }
  log.push(J[2] + " import=" + ok + " " + s); }
log.join("\n");
