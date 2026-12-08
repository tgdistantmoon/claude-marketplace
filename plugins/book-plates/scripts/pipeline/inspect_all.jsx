// Inspect one main PSD: dumps its layers, opens EVERY page smart object (they stay open for editing),
// dumps their layer trees, and writes previews.
// Usage (from book-plates/):
//   ps-run -e '$.global.__DOC="BC_31.psd"; $.global.__OUT="/abs/scratch/dir/"; $.evalFile(new File("<book-plates plugin root>/scripts/inspect.jsx"))'
// Writes <OUT><tag>_comp.jpg and <OUT><tag>_Layer<N>.jpg (one per SO).
app.preferences.rulerUnits = Units.PIXELS;
(function () {
  var DN = $.global.__DOC, OUT = $.global.__OUT;
  var main = app.documents.getByName(DN), tag = DN.replace(/\.ps[db]$/i, ""), out = [];
  function exp(doc, file, h) { var dup = doc.duplicate("p", true); dup.resizeImage(null, UnitValue(h, "px"), 72, ResampleMethod.BICUBIC);
    var o = new JPEGSaveOptions(); o.quality = 8; dup.saveAs(new File(OUT + file), o, true); dup.close(SaveOptions.DONOTSAVECHANGES); }
  function walk(c, depth) {
    for (var i = 0; i < c.layers.length; i++) {
      var l = c.layers[i], b = l.bounds;
      var s = new Array(depth + 2).join("  ") + "[" + l.typename + "] " + l.name + " vis=" + l.visible + " op=" + Math.round(l.opacity) + " " + String(l.blendMode).replace("BlendMode.", "");
      try { s += " " + String(l.kind).replace("LayerKind.", ""); } catch (e) {}
      try { s += " b=" + [b[0].value, b[1].value, b[2].value, b[3].value].join(","); } catch (e) {}
      try { if (l.grouped) s += " CLIP"; } catch (e) {}
      try { if (l.kind == LayerKind.TEXT) { var t = l.textItem; s += " " + t.font + " " + Math.round(t.size.value) + " " + t.kind;
        try { if (t.kind == TextType.PARAGRAPHTEXT) s += " box=" + Math.round(t.width.value) + "x" + Math.round(t.height.value); } catch (e) {}
        s += "  T='" + t.contents.replace(/\r/g, "|").substring(0, 100) + "'"; } } catch (e) {}
      out.push(s);
      if (l.typename == "LayerSet") walk(l, depth + 1);
    }
  }
  app.activeDocument = main;
  if (!$.global.__NOCOMP) exp(main, tag + "_comp.jpg", 1080);
  walk(main, -1);
  var sos = [];
  for (var i = 0; i < main.artLayers.length; i++) if (main.artLayers[i].kind == LayerKind.SMARTOBJECT && main.artLayers[i].visible && main.artLayers[i].name.indexOf("SOURCE") != 0) sos.push(main.artLayers[i].name);
  for (var k = 0; k < sos.length; k++) {
    app.activeDocument = main;
    main.activeLayer = main.artLayers.getByName(sos[k]);
    executeAction(stringIDToTypeID("placedLayerEditContents"), new ActionDescriptor(), DialogModes.NO);
    var so = app.activeDocument;
    out.push("=== main '" + sos[k] + "' -> SO doc '" + so.name + "' " + so.width.value + "x" + so.height.value);
    walk(so, 0);
    exp(so, tag + "_" + sos[k].replace(/ /g, "") + ".jpg", 1000);
  }
  app.activeDocument = main;
  return out.join("\n");
})();
