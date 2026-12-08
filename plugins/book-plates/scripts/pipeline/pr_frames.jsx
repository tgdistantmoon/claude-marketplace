// Export a JPEG at the middle of every book-track clip into C.out + ($.global.__SUB || "cut0") + "/NAME_START.jpg".
// Disabled clips are enabled for the export and set back. $.global.__SKIP = regex string of nest names to skip (e.g. "_\\d+$").
app.enableQE(); var qs = qe.project.getActiveSequence(), st = M.getSettings(), out = [], dir = C.out + ($.global.__SUB || "cut0") + "/";
new Folder(dir).create(); var skip = $.global.__SKIP ? new RegExp($.global.__SKIP) : null;
for (var i = 0; i < BOOK.clips.numItems; i++) { var c = BOOK.clips[i]; if (skip && skip.test(c.name)) continue; var was = c.disabled; if (was) c.disabled = false;
  var t = new Time(); t.seconds = (c.start.seconds + c.end.seconds) / 2; var tc = t.getFormatted(st.videoFrameRate, st.videoDisplayFormat);
  qs.exportFrameJPEG(tc, dir + c.name + "_" + Math.round(c.start.seconds)); out.push(c.name + " " + tc + (was ? " (was disabled)" : ""));
  $.sleep(1500); if (was) c.disabled = true; }
out.join("\n");
