// br_frames.jsx -> export frames of the sequence (full res, with effects) via QE.
// $.global.__FR = [[seconds, "/abs/path/without/ext", "jpeg"|"tiff"], ...]. Exports run async; this waits __WAIT ms after each (default 1500 jpeg / 4000 tiff).
// Never overwrites: an existing file is skipped and reported. Check the files with br_check.py afterwards.
app.enableQE(); var qs = qe.project.getActiveSequence(), st = settings(S), out = [], FR = $.global.__FR;
if (qs.name != S.name) throw new Error("QE active sequence is " + qs.name + ", not " + S.name);
for (var i = 0; i < FR.length; i++) { var sec = FR[i][0], pth = FR[i][1], kind = FR[i][2] || "jpeg", ext = kind == "tiff" ? ".tif" : ".jpg";
  if (new File(pth + ext).exists) { out.push("EXISTS (skipped) " + pth + ext); continue; }
  new Folder(new File(pth).parent.fsName).create();
  var t = new Time(); t.seconds = sec; var tc = t.getFormatted(st.videoFrameRate, st.videoDisplayFormat);
  if (kind == "tiff") qs.exportFrameTIFF(tc, pth); else qs.exportFrameJPEG(tc, pth);
  $.sleep($.global.__WAIT || (kind == "tiff" ? 4000 : 1500)); out.push(tc + " " + pth + ext); }
out.join("\n");
