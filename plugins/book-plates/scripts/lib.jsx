// Book-plate helpers. Load with:  $.evalFile(new File("<book-plates plugin root>/scripts/lib.jsx"));
// All geometry in pixels (smart-object pages are 72 dpi).
app.preferences.rulerUnits = Units.PIXELS;
app.preferences.typeUnits = TypeUnits.PIXELS;

var BP = {};

BP.bx = function (l) { var b = l.bounds; return [b[0].value, b[1].value, b[2].value, b[3].value]; };
BP.doc = function (n) { var d = app.documents.getByName(n); app.activeDocument = d; return d; };

// Smart quotes: " and ' become curly by context, -- becomes an em dash.
BP.sq = function (s) {
  var r = "";
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i), p = i > 0 ? s.charAt(i - 1) : " ";
    if (ch == '"') r += (/[\s\(—\r]/.test(p)) ? "“" : "”";
    else if (ch == "'") r += (/[\s\(—\r]/.test(p)) ? "‘" : "’";
    else r += ch;
  }
  return r.replace(/--/g, "—");
};
BP.paras = function (arr) { return BP.sq(arr.join("\r\r")); };

// First paragraph-text layer in a group = the body copy.
BP.body = function (g) {
  for (var i = 0; i < g.artLayers.length; i++) {
    var l = g.artLayers[i];
    if (l.kind == LayerKind.TEXT && l.textItem.kind == TextType.PARAGRAPHTEXT) return l;
  }
  return null;
};

BP.black = function () { var c = new SolidColor(); c.rgb.red = 0; c.rgb.green = 0; c.rgb.blue = 0; return c; };
BP.white = function () { var c = new SolidColor(); c.rgb.red = 255; c.rgb.green = 255; c.rgb.blue = 255; return c; };

// New point-text layer placed directly BELOW `below` (use a NON-clipped layer, e.g. the header,
// or the caption becomes part of a clipping chain and disappears). (x,y) = baseline anchor.
BP.addPoint = function (g, below, txt, font, size, just, x, y, name) {
  var l = g.artLayers.add(); l.kind = LayerKind.TEXT;
  l.move(below, ElementPlacement.PLACEAFTER);
  if (l.grouped) l.grouped = false;
  var t = l.textItem; t.font = font; t.size = UnitValue(size, "px"); t.justification = just; t.color = BP.black();
  t.contents = BP.sq(txt); t.position = [x, y]; l.name = name; return l;
};
BP.caption = function (g, below, txt, cx, baseline) {
  return BP.addPoint(g, below, txt, "Alegreya-Italic", 62, Justification.CENTER, cx, baseline, "Plate Caption");
};
// Recto page number, mirrored from the verso (62px outside the text column, header baseline).
BP.rectoNumber = function (g, header, bodyLayer, num) {
  return BP.addPoint(g, header, String(num), "Alegreya-Regular", 75, Justification.RIGHT,
    bodyLayer.bounds[2].value + 62, header.textItem.position[1].value, String(num));
};

// Move/resize a paragraph text box vertically (overflow is simply cut off at the bottom).
BP.setBox = function (l, top, bottom) {
  var t = l.textItem; t.position = [t.position[0].value, top]; t.height = UnitValue(bottom - top, "px");
};

// Copy the top layer of a main doc into a new working doc "proc_<tag>" with ALL pixels
// (revealAll, because a merge or flatten clips to the canvas). Desaturate unless keepColor.
BP.makeProc = function (mainName, tag, keepColor) {
  var m = BP.doc(mainName);
  var nd = app.documents.add(m.width, m.height, 72, "proc_" + tag, NewDocumentMode.RGB, DocumentFill.TRANSPARENT);
  app.activeDocument = m;
  m.layers[0].duplicate(nd, ElementPlacement.PLACEATBEGINNING);
  app.activeDocument = nd;
  nd.layers[nd.layers.length - 1].remove();
  nd.revealAll(); nd.trim(TrimType.TRANSPARENT);
  nd.artLayers[0].name = "img";
  if (!keepColor) nd.artLayers[0].desaturate();
  return nd;
};

// Percentile (from the top, as a fraction) of a channel histogram, e.g. 0.005 = 99.5th percentile.
BP.hiPct = function (h, p) { var tot = 0, i; for (i = 0; i < 256; i++) tot += h[i]; var acc = 0;
  for (i = 255; i >= 0; i--) { acc += h[i]; if (acc >= tot * p) return i; } return 0; };

// Place proc doc's layer into a page SO:
//  J = {so, proc, grp, old, oldGrp, rect, mask, R:[x0,y0,x1,y1]}
//  The image goes directly above J.old (old is hidden), is cover-fitted and centred on R;
//  the rectangle is reshaped to R; the white mask gets its old hole filled and a new hole cut 12px inside R.
BP.place = function (J) {
  var so = app.documents.getByName(J.so);
  var g = so.layerSets.getByName(J.grp), og = so.layerSets.getByName(J.oldGrp);
  var old = og.artLayers.getByName(J.old);
  var proc = BP.doc(J.proc);
  var img = proc.artLayers[0].duplicate(old, ElementPlacement.PLACEBEFORE);
  app.activeDocument = so;
  img.name = "Plate Image"; old.visible = false;
  var R = J.R, RW = R[2] - R[0], RH = R[3] - R[1];
  var rect = g.artLayers.getByName(J.rect), ob = BP.bx(rect);
  rect.resize(RW / (ob[2] - ob[0]) * 100, RH / (ob[3] - ob[1]) * 100, AnchorPosition.TOPLEFT);
  var rb = BP.bx(rect); rect.translate(R[0] - rb[0], R[1] - rb[1]);
  var ib = BP.bx(img), sc = Math.max(RW / (ib[2] - ib[0]), RH / (ib[3] - ib[1])) * 100;
  img.resize(sc, sc, AnchorPosition.MIDDLECENTER); ib = BP.bx(img);
  img.translate((R[0] + R[2]) / 2 - (ib[0] + ib[2]) / 2, (R[1] + R[3]) / 2 - (ib[1] + ib[3]) / 2);
  var mk = g.artLayers.getByName(J.mask); so.activeLayer = mk;
  so.selection.select([[ob[0] - 4, ob[1] - 4], [ob[2] + 4, ob[1] - 4], [ob[2] + 4, ob[3] + 4], [ob[0] - 4, ob[3] + 4]]);
  so.selection.fill(BP.white());
  var I = 12;
  so.selection.select([[R[0] + I, R[1] + I], [R[2] - I, R[1] + I], [R[2] - I, R[3] - I], [R[0] + I, R[3] - I]]);
  so.selection.clear(); so.selection.deselect();
  return "rect=" + BP.bx(rect).join(",") + " img=" + BP.bx(img).join(",");
};

// Export a downsized JPEG of any open doc (flattened duplicate; the original is untouched).
BP.preview = function (docName, outFile, height) {
  var d = BP.doc(docName); var dup = d.duplicate("p", true);
  dup.resizeImage(null, UnitValue(height || 900, "px"), 72, ResampleMethod.BICUBIC);
  var o = new JPEGSaveOptions(); o.quality = 8; dup.saveAs(new File(outFile), o, true);
  dup.close(SaveOptions.DONOTSAVECHANGES);
};
