// Dump the image track and book track of the named sequence (as JSON-able objects). Needs pr_common.jsx loaded first.
function dumpTrack(t) { var r = []; for (var i = 0; i < t.clips.numItems; i++) { var c = t.clips[i], pi = c.projectItem, mp = "";
  try { mp = pi.getMediaPath(); } catch (e) {}
  r.push({ start: c.start.seconds, end: c.end.seconds, startTicks: c.start.ticks, endTicks: c.end.ticks, inPt: c.inPoint.seconds, name: c.name,
    nodeId: pi ? pi.nodeId : "", isSeq: pi ? pi.isSequence() : false, media: mp, disabled: c.disabled, motion: motion(c) }); }
  r.sort(function (a, b) { return a.start - b.start; }); return r; }
var counts = []; for (var i = 0; i < M.videoTracks.numTracks; i++) counts.push("V" + (i + 1) + ":" + M.videoTracks[i].clips.numItems);
({ seq: M.name, frame: [M.frameSizeHorizontal, M.frameSizeVertical], video: counts.join(" "), audio: audioCounts(M), img: dumpTrack(IMG), book: dumpTrack(BOOK) });
