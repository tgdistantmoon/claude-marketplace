// Book-plate pipeline library. Load via the hdr.jsx that setup.sh writes (sets $.global.__S = scratch dir with trailing /, $.global.__LESSON = "L06").
$.evalFile(new File($.global.__BPDIR + "/lib.jsx"));
var L4 = {};
L4.PSD = $.global.__VFX + "/BC_Psd/B-Roll/";
L4.S = $.global.__S; L4.LESSON = $.global.__LESSON;
// visibility snapshot of main-doc top-level layers
L4.vis = function (d) { var o = []; for (var i = 0; i < d.layers.length; i++) o.push(d.layers[i].name + "=" + d.layers[i].visible); return o.join(";"); };
L4.restoreVis = function (d, snap) { app.activeDocument = d; var a = snap.split(";"); for (var i = 0; i < a.length; i++) { var k = a[i].lastIndexOf("="); var n = a[i].substring(0, k), v = a[i].substring(k + 1) == "true"; try { var l = d.layers.getByName(n); if (l.visible != v) l.visible = v; } catch (e) {} } };
L4.open = function (tag, img, subject) {
  var d; try { d = app.documents.getByName(tag + ".psd"); app.activeDocument = d; } catch (e) { try { d = app.documents.getByName(tag + ".psb"); app.activeDocument = d; } catch (e2) { var pf = new File(L4.PSD + tag + ".psb"); d = app.open(pf.exists ? pf : new File(L4.PSD + tag + ".psd")); } }
  var snap = L4.vis(d);
  var f = new File(L4.S + "vis_" + tag + ".txt"); f.encoding = "UTF-8"; f.open("w"); f.write(snap); f.close();
  // place the source image on top as a hidden embedded SO
  var has = false; for (var i = 0; i < d.layers.length; i++) if (d.layers[i].name.indexOf("SOURCE – ") == 0 && d.layers[i].name.indexOf("(" + L4.LESSON + ")") > 0) has = true;
  if (!has) {
    d.activeLayer = d.layers[0];
    var desc = new ActionDescriptor(); desc.putPath(charIDToTypeID("null"), new File(img));
    executeAction(charIDToTypeID("Plc "), desc, DialogModes.NO);
    d.activeLayer.name = "SOURCE – " + subject + " (" + L4.LESSON + ")"; d.activeLayer.visible = false;
  }
  return snap;
};
// open an image file as a proc doc (full pixels, RGB 8-bit)
L4.proc = function (tag, img, keepColor) {
  try { app.documents.getByName("proc_" + tag).close(SaveOptions.DONOTSAVECHANGES); } catch (e) {}
  var d = app.open(new File(img));
  if (d.mode != DocumentMode.RGB) d.changeMode(ChangeMode.RGB);
  if (d.bitsPerChannel != BitsPerChannelType.EIGHT) d.bitsPerChannel = BitsPerChannelType.EIGHT;
  d.flatten(); var dup = d.duplicate("proc_" + tag, true); d.close(SaveOptions.DONOTSAVECHANGES);
  app.activeDocument = dup; dup.resizeImage(null, null, 72, ResampleMethod.NONE);
  if (dup.artLayers[0].isBackgroundLayer) dup.artLayers[0].isBackgroundLayer = false;
  if (!keepColor) dup.artLayers[0].desaturate();
  return dup.width.value + "x" + dup.height.value;
};
L4.inspect = function (tag, nocomp) {
  var _dn = tag + ".psd"; try { app.documents.getByName(_dn); } catch (e) { _dn = tag + ".psb"; } $.global.__DOC = _dn; $.global.__OUT = L4.S + "r/"; $.global.__NOCOMP = !!nocomp;
  var r = $.evalFile(new File($.global.__BPDIR + "/pipeline/inspect_all.jsx"));
  var f = new File(L4.S + "vis_" + tag + ".txt"); f.open("r"); var snap = f.read(); f.close();
  var d; try { d = app.documents.getByName(tag + ".psd"); } catch (e) { d = app.documents.getByName(tag + ".psb"); } L4.restoreVis(d, snap);
  return r;
};
L4.find = function (c, n) { // recursive find by name, skipping "(original)"
  for (var i = 0; i < c.layers.length; i++) { var l = c.layers[i]; if (l.name == n) return l; }
  for (var i = 0; i < c.layers.length; i++) { var l = c.layers[i]; if (l.typename == "LayerSet") { var r = L4.find(l, n); if (r) return r; } }
  return null;
};
// duplicate top-level groups: pairs [oldName, newName, origRename]
L4.unc = function (g) { for (var i = 0; i < g.layers.length; i++) { var l = g.layers[i]; if (/ copy( \d+)?$/.test(l.name)) l.name = l.name.replace(/ copy( \d+)?$/, ""); if (l.typename == "LayerSet") L4.unc(l); } };
// delete nested "ORIGINAL…" groups and "(original)…" layers inside a CLAUDE copy (they come out visible after a group duplicate; the full originals stay in the hidden top-level ORIGINAL group)
L4.purge = function (g) { var n = 0; for (var i = g.layers.length - 1; i >= 0; i--) { var l = g.layers[i];
  if ((l.typename == "LayerSet" && /^ORIGINAL/.test(l.name)) || /^\(original\)/.test(l.name)) { l.remove(); n++; } else if (l.typename == "LayerSet") n += L4.purge(l); } return n; };
// discard edits: close the open page-SO docs without saving and reopen them from the main doc (main layer names)
// true only for an open page-SO edit doc (lives in a temp folder), never for a main plate PSB in BC_Psd or any other user file
L4.isSOdoc = function (x) { if (!/\.psb$/i.test(x.name)) return false; var f = ""; try { f = x.fullName.fsName; } catch (e) { return false; }
  return f.indexOf("/BC_Psd/") < 0 && /^Layer \d+( copy( \d+)?)?\.psb$|^[^\/]*\.psb$/.test(x.name) && /\/(T|tmp|var\/folders)\//.test(f); };
L4.reopen = function (tag, mains) { for (var i = app.documents.length - 1; i >= 0; i--) { var x = app.documents[i]; if (L4.isSOdoc(x) && x.name != tag + ".psb") x.close(SaveOptions.DONOTSAVECHANGES); }
  var o = []; for (var k = 0; k < mains.length; k++) o.push(mains[k] + "->" + L4.editSO(tag, mains[k])); return o.join(","); };
L4.dup = function (soName, pairs) {
  var so = BP.doc(soName), out = [];
  for (var i = 0; i < pairs.length; i++) {
    var ex = null; try { ex = so.layerSets.getByName(pairs[i][1]); } catch (e) {}
    if (ex) { L4.unc(ex); out.push("exists " + pairs[i][1]); continue; }
    var g = so.layerSets.getByName(pairs[i][0]);
    var d = g.duplicate(g, ElementPlacement.PLACEBEFORE); d.name = pairs[i][1]; L4.unc(d); var np = L4.purge(d);
    g.name = pairs[i][2]; g.visible = false; d.visible = true; out.push(d.name + (np ? " (purged " + np + " nested originals)" : ""));
  }
  for (var i = 0; i < pairs.length; i++) { var g = so.layerSets.getByName(pairs[i][2]); if (g.visible) g.visible = false; }
  return out.join(",");
};
L4.white = function (so, l) { try { l.allLocked = false; l.transparentPixelsLocked = false; } catch (e) {} so.activeLayer = l; so.selection.selectAll(); so.selection.fill(BP.white()); so.selection.deselect(); };
L4.selR = function (so, R, I) { I = I || 0; so.selection.select([[R[0] + I, R[1] + I], [R[2] - I, R[1] + I], [R[2] - I, R[3] - I], [R[0] + I, R[3] - I]]); };

L4.hasMask = function (so, l) { so.activeLayer = l; var r = new ActionReference(); r.putEnumerated(charIDToTypeID("Lyr "), charIDToTypeID("Ordn"), charIDToTypeID("Trgt")); return executeActionGet(r).getBoolean(stringIDToTypeID("hasUserMask")); };
L4.dropMask = function (so, l) { if (!L4.hasMask(so, l)) return false; var r = new ActionReference(); r.putEnumerated(charIDToTypeID("Chnl"), charIDToTypeID("Chnl"), charIDToTypeID("Msk "));
  var d = new ActionDescriptor(); d.putReference(charIDToTypeID("null"), r); executeAction(charIDToTypeID("Dlt "), d, DialogModes.NO); return true; };
// J={so, grp, img, rect, mask, tex, R, proc, kill:[names], imgGrp}
L4.plate = function (J) {
  var so = BP.doc(J.so), g = so.layerSets.getByName(J.grp);
  var ig = J.imgGrp ? so.layerSets.getByName(J.imgGrp) : g;
  var old = L4.find(ig, J.img);
  var proc = BP.doc(J.proc);
  var img = proc.artLayers[0].duplicate(old, ElementPlacement.PLACEBEFORE);
  app.activeDocument = so; img.move(old, ElementPlacement.PLACEBEFORE); img.name = "Plate Image";
  if (img.grouped) img.grouped = false;
  img.blendMode = BlendMode.NORMAL; img.opacity = 100; img.visible = true;
  old.remove();
  if (J.kill) for (var k = 0; k < J.kill.length; k++) { var x = L4.find(g, J.kill[k]); if (x) x.remove(); }
  var R = J.R, RW = R[2] - R[0], RH = R[3] - R[1];
  var rect = J.rect ? L4.find(g, J.rect) : null;
  if (rect) { var ob = BP.bx(rect);
  rect.resize(RW / (ob[2] - ob[0]) * 100, RH / (ob[3] - ob[1]) * 100, AnchorPosition.TOPLEFT);
  var rb = BP.bx(rect); rect.translate(R[0] - rb[0], R[1] - rb[1]); }
  var ib = BP.bx(img), sc = Math.max(RW / (ib[2] - ib[0]), RH / (ib[3] - ib[1])) * 100 * (J.zoom || 1);
  img.resize(sc, sc, AnchorPosition.MIDDLECENTER); ib = BP.bx(img);
  var ox = J.off ? J.off[0] : 0, oy = J.off ? J.off[1] : 0;
  img.translate((R[0] + R[2]) / 2 - (ib[0] + ib[2]) / 2 + ox, (R[1] + R[3]) / 2 - (ib[1] + ib[3]) / 2 + oy);
  // clear image outside R
  so.activeLayer = img; L4.selR(so, R, 0); so.selection.invert(); so.selection.clear(); so.selection.deselect();
  if (J.mask) { var mk = L4.find(g, J.mask); L4.dropMask(so, mk); L4.white(so, mk); so.activeLayer = mk; L4.selR(so, R, J.inset == null ? 12 : J.inset); so.selection.clear(); so.selection.deselect(); }
  if (J.tex) { var t = L4.find(g, J.tex); L4.dropMask(so, t); so.activeLayer = t; L4.selR(so, [R[0] - 60, R[1] - 60, R[2] + 60, R[3] + 60]); so.selection.clear(); so.selection.deselect(); }
  var gr = []; for (var i = 0; i < g.artLayers.length; i++) if (g.artLayers[i].grouped) gr.push(g.artLayers[i].name);
  return "rect=" + (rect ? BP.bx(rect).join(",") : "-") + " img=" + BP.bx(img).join(",") + " clipped=" + gr.join("/");
};
L4.setText = function (so, grp, name, txt, newName, box) {
  var d = BP.doc(so), l = L4.find(d.layerSets.getByName(grp), name);
  l.textItem.contents = BP.sq(txt); if (newName) l.name = newName; if (box) BP.setBox(l, box[0], box[1]); return l;
};
L4.ren = function (so, grp, map) { var d = BP.doc(so), g = d.layerSets.getByName(grp); for (var k in map) { var l = L4.find(g, k); if (l) l.name = map[k]; } };
L4.caption = function (so, grp, below, txt, cx, base, name, font, size) {
  var d = BP.doc(so), g = d.layerSets.getByName(grp); var b = L4.find(g, below);
  return BP.addPoint(g, b, txt, font || "Alegreya-Italic", size || 62, Justification.CENTER, cx, base, name || "Caption");
};
L4.prev = function (so, f, h) { BP.preview(so, L4.S + "r/" + f, h || 1000); return f; };
// white point: per channel for colour, luminance for grey. black: optional black point
L4.levels = function (tag, color, black, pct) {
  var d = BP.doc("proc_" + tag), L = d.artLayers[0]; pct = pct || 0.005; black = black || 0; var o = [];
  if (color) { var cc = d.componentChannels;
    var ws = []; for (var i = 0; i < 3; i++) ws.push(BP.hiPct(cc[i].histogram, pct));
    for (var i = 0; i < 3; i++) { var w = ws[i]; d.activeChannels = [cc[i]]; L.adjustLevels(black, Math.max(w, black + 10), 1, 0, 255); o.push(w); }
    d.activeChannels = cc;
  } else { var h = d.histogram, w = BP.hiPct(h, pct); L.adjustLevels(black, Math.max(w, black + 10), 1, 0, 255); o.push(w); }
  return o.join(",");
};
L4.crop = function (tag, b) { var d = BP.doc("proc_" + tag); d.crop([b[0], b[1], b[2], b[3]]); return d.width.value + "x" + d.height.value; };
L4.finish = function (tag, sos, noSave) {
  var o = [];
  for (var i = 0; i < sos.length; i++) { var so = BP.doc(sos[i]);
    for (var k = 0; k < so.layerSets.length; k++) { var ls = so.layerSets[k]; if (ls.name.indexOf("ORIGINAL") == 0 && ls.visible) { ls.visible = false; o.push("hid " + ls.name); } }
    so.save(); so.close(SaveOptions.DONOTSAVECHANGES); o.push("saved " + sos[i]); }
  for (var i = app.documents.length - 1; i >= 0; i--) { var x = app.documents[i]; if (L4.isSOdoc(x) && x.name != tag + ".psb") { o.push("closed untouched " + x.name); x.close(SaveOptions.DONOTSAVECHANGES); } }
  try { app.documents.getByName("proc_" + tag).close(SaveOptions.DONOTSAVECHANGES); } catch (e) {}
  var d; try { d = BP.doc(tag + ".psd"); } catch (e) { d = BP.doc(tag + ".psb"); }
  var f = new File(L4.S + "vis_" + tag + ".txt"); f.open("r"); var snap = f.read(); f.close(); L4.restoreVis(d, snap);
  for (var i = 0; i < d.layers.length; i++) if (d.layers[i].name.indexOf("SOURCE") == 0 && d.layers[i].visible) d.layers[i].visible = false;
  var bl = d.layers[d.layers.length - 1]; if (!bl.visible) { bl.visible = true; o.push("base made visible"); }
  // main composite preview
  L4.prev(d.name, tag + "_main.jpg", 1080);
  if (!noSave) { try { d.save(); o.push("PSD saved"); } catch (e) { o.push("PSD SAVE FAILED: " + e);
      try { var pf = new File(L4.PSD + tag + ".psb"); var ds = new ActionDescriptor(), fm = new ActionDescriptor();
        fm.putBoolean(stringIDToTypeID("maximizeCompatibility"), true);
        ds.putObject(charIDToTypeID("As  "), stringIDToTypeID("largeDocumentFormat"), fm);
        ds.putPath(charIDToTypeID("In  "), pf); ds.putBoolean(charIDToTypeID("LwCs"), true);
        app.activeDocument = d; executeAction(charIDToTypeID("save"), ds, DialogModes.NO);
        o.push("SAVED AS PSB " + pf.fsName + " exists=" + pf.exists + " size=" + pf.length); } catch (e2) { o.push("PSB SAVE FAILED: " + e2); } } }
  var base = d.layers[d.layers.length - 1]; base.visible = false;
  var po = new PNGSaveOptions(); po.compression = 3; po.interlaced = false;
  d.saveAs(new File(L4.S + "png/" + tag + ".png"), po, true);
  base.visible = true;
  o.push("png exported");
  return o.join("; ");
};

// generic runner
L4.run = function (spec) {
  var _f = new File(L4.S + "txt.jsx"); _f.encoding = "UTF-8"; $.evalFile(_f);
  var o = [], t = spec.tag, P = spec.proc;
  if (P) {
    o.push(L4.proc(t, spec.img, P.color));
    if (P.crop) o.push(L4.crop(t, P.crop));
    if (P.rot) { BP.doc("proc_" + t).rotateCanvas(P.rot); }
    if (P.fills) { var pd = BP.doc("proc_" + t); for (var k = 0; k < P.fills.length; k++) { var F = P.fills[k], base = pd.artLayers[pd.artLayers.length - 1];
      var cp = base.duplicate(); cp.translate(F[4], F[5]); pd.activeLayer = cp; L4.selR(pd, [F[0], F[1], F[2], F[3]]); pd.selection.invert(); pd.selection.clear(); pd.selection.deselect(); cp.merge(); }
      pd.crop([0, 0, pd.width.value, pd.height.value]); o.push("patched " + P.fills.length); } // [x0,y0,x1,y1,dx,dy] in cropped px: cover the box with the image shifted by (dx,dy) (pixel at x comes from x-dx), e.g. collector stamps
    if (P.levels !== false) o.push("lv " + L4.levels(t, P.color && !P.lum, P.black, P.pct));
  }
  for (var i = 0; i < spec.pages.length; i++) {
    var pg = spec.pages[i];
    if (pg.dup) o.push(L4.dup(pg.so, pg.dup));
    if (pg.plate) { pg.plate.so = pg.so; pg.plate.proc = "proc_" + t; o.push(L4.plate(pg.plate)); }
    if (pg.patches) for (var k = 0; k < pg.patches.length; k++) { var q = pg.patches[k]; o.push(L4.selfPatch(pg.so, q.grp, q.layer, q.box, q.dx, q.dy)); } // {grp,layer,box,dx,dy}
    if (pg.texcopy) for (var k = 0; k < pg.texcopy.length; k++) { var q = pg.texcopy[k]; o.push(L4.patchTex(q.src, q.srcLayer, pg.so, q.grp, q.layer, q.box)); } // {src,srcLayer,grp,layer,box}: copy texture from another open SO
    if (pg.texts) for (var k = 0; k < pg.texts.length; k++) { var x = pg.texts[k]; L4.setText(pg.so, x.grp, x.name, x.txt, x.newName, x.box); }
    if (pg.body) { var d = BP.doc(pg.so), b = L4.find(d.layerSets.getByName(pg.body.grp), pg.body.name);
      b.textItem.contents = BP.paras(pg.body.paras); if (pg.body.newName) b.name = pg.body.newName; if (pg.body.box) BP.setBox(b, pg.body.box[0], pg.body.box[1]); }
    if (pg.adds) for (var k = 0; k < pg.adds.length; k++) { var a = pg.adds[k]; var d = BP.doc(pg.so), g = d.layerSets.getByName(a.grp);
      var bl = L4.find(g, a.below); var ex = L4.find(g, a.name); if (ex) ex.remove();
      BP.addPoint(g, bl, a.txt, a.font || "Alegreya-Italic", a.size || 62, a.just ? (typeof a.just == "string" ? Justification[a.just] : a.just) : Justification.CENTER, a.x, a.y, a.name); }
    if (pg.paras) for (var k = 0; k < pg.paras.length; k++) { var a = pg.paras[k]; o.push("para " + L4.addPara(pg.so, a.grp, a.below, a.paras, a.box, a.name, a.size)); } // {grp,below,paras,box,name,size?}
    if (pg.ren) L4.ren(pg.so, pg.ren.grp, pg.ren.map);
    if (pg.del) { var d = BP.doc(pg.so); for (var k = 0; k < pg.del.length; k++) { var x = L4.find(d.layerSets.getByName(pg.del[k][0]), pg.del[k][1]); if (x) x.remove(); } }
    o.push(L4.prev(pg.so, t + "_" + pg.so.replace(/[ .]/g, "") + ".jpg"));
  }
  return o.join("\n");
};

L4.lv = function (tag, b, w, g) { var d = BP.doc("proc_" + tag); d.artLayers[0].adjustLevels(b, w, g || 1, 0, 255); return "lv " + b + "/" + w; };

// duplicate group, keep only its first keepN children in the copy (the rest are hidden older layers, kept in ORIGINAL)
L4.dupTrim = function (soName, oldN, newN, origN, keepN) {
  var so = BP.doc(soName), ex = null; try { ex = so.layerSets.getByName(newN); } catch (e) {}
  if (ex) return "exists " + newN;
  var g = so.layerSets.getByName(oldN);
  var d = g.duplicate(g, ElementPlacement.PLACEBEFORE); d.name = newN; L4.unc(d);
  while (d.layers.length > keepN) d.layers[d.layers.length - 1].remove();
  for (var i = 0; i < d.layers.length; i++) if (!d.layers[i].visible) d.layers[i].visible = true;
  g.name = origN; g.visible = false; d.visible = true; return newN + " (" + d.layers.length + ")";
};

L4.editSO = function (tag, layerName) { var m; try { m = BP.doc(tag + ".psd"); } catch (e) { m = BP.doc(tag + ".psb"); } m.activeLayer = m.artLayers.getByName(layerName);
  executeAction(stringIDToTypeID("placedLayerEditContents"), new ActionDescriptor(), DialogModes.NO); return app.activeDocument.name; };

// copy texture region from another (full) SO texture into this SO's texture layer; box=[x0,y0,x1,y1]
L4.patchTex = function (srcSO, srcLayer, dstSO, dstGrp, dstLayer, box) {
  var s = BP.doc(srcSO), sl = L4.find(s, srcLayer); s.activeLayer = sl;
  L4.selR(s, box); s.selection.copy(); s.selection.deselect();
  var d = BP.doc(dstSO), g = d.layerSets.getByName(dstGrp), tl = L4.find(g, dstLayer);
  d.activeLayer = tl; L4.selR(d, box); var p = d.paste(true); // paste into same place
  p.blendMode = BlendMode.NORMAL; p.move(tl, ElementPlacement.PLACEBEFORE);
  var nm = tl.name, bm = tl.blendMode; var m = p.merge(); m.name = nm; m.blendMode = bm; return "patched " + BP.bx(m).join(",");
};

// corners of every visible page SO in the main doc: "name|soW|soH|TLx,TLy,TRx,TRy,BRx,BRy,BLx,BLy"
L4.corners = function (tag) {
  var d; try { d = BP.doc(tag + ".psd"); } catch (e) { d = BP.doc(tag + ".psb"); } var out = [];
  for (var i = 0; i < d.artLayers.length; i++) { var l = d.artLayers[i];
    if (l.kind != LayerKind.SMARTOBJECT || l.name.indexOf("SOURCE") == 0 || !l.visible) continue;
    d.activeLayer = l; var r = new ActionReference(); r.putEnumerated(charIDToTypeID("Lyr "), charIDToTypeID("Ordn"), charIDToTypeID("Trgt"));
    var so = executeActionGet(r).getObjectValue(stringIDToTypeID("smartObjectMore"));
    var k = so.hasKey(stringIDToTypeID("nonAffineTransform")) ? stringIDToTypeID("nonAffineTransform") : stringIDToTypeID("transform");
    var L = so.getList(k), v = []; for (var j = 0; j < L.count; j++) v.push(Math.round(L.getDouble(j)));
    var sz = so.getObjectValue(stringIDToTypeID("size"));
    out.push(l.name + "|" + Math.round(sz.getDouble(stringIDToTypeID("width"))) + "|" + Math.round(sz.getDouble(stringIDToTypeID("height"))) + "|" + v.join(","));
  }
  return out.join("\n");
};

// patch a texture hole with texture from elsewhere on the same layer: copy srcBox, shift by (dx,dy), keep only dstBox
L4.selfPatch = function (soName, grp, layerName, dstBox, dx, dy) {
  var so = BP.doc(soName), g = so.layerSets.getByName(grp), tl = L4.find(g, layerName);
  var nm = tl.name, bm = tl.blendMode;
  var c = tl.duplicate(); c.translate(dx, dy); c.blendMode = BlendMode.NORMAL;
  so.activeLayer = c; L4.selR(so, dstBox); so.selection.invert(); so.selection.clear(); so.selection.deselect();
  var m = c.merge(); m.name = nm; m.blendMode = bm; return "selfPatch " + dstBox.join(",");
};

// new paragraph-text body layer (Alegreya 75, justified, hyphenated) placed below `below` in grp; box=[x0,y0,x1,y1]
L4.addPara = function (soName, grp, below, paras, box, name, size) {
  var so = BP.doc(soName), g = so.layerSets.getByName(grp), bl = L4.find(g, below);
  var ex = L4.find(g, name); if (ex) ex.remove();
  var l = g.artLayers.add(); l.kind = LayerKind.TEXT; l.move(bl, ElementPlacement.PLACEAFTER); if (l.grouped) l.grouped = false;
  var t = l.textItem; t.kind = TextType.PARAGRAPHTEXT; t.font = "Alegreya-Regular"; t.size = UnitValue(size || 75, "px");
  t.color = BP.black(); t.justification = Justification.LEFTJUSTIFIED; t.hyphenation = true;
  t.useAutoLeading = false; t.leading = UnitValue(Math.round((size || 75) * 95 / 75), "px");
  t.position = [box[0], box[1]]; t.width = UnitValue(box[2] - box[0], "px"); t.height = UnitValue(box[3] - box[1], "px");
  t.contents = BP.paras(paras); l.name = name; return BP.bx(l).join(",");
};
