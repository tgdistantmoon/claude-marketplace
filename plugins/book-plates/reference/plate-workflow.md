# Plate PSDs: anatomy and per-document workflow (Photoshop)

Plate PSDs live in `<vfxRoot>/BC_Psd/B-Roll/BC_XX.psd` (or `.psb`; 8K 7680×4320 plates from the B-Roll master setup). Usually several
are open at once; work on whatever is open (`app.documents`). Don't hard-code names from an earlier session.

## Anatomy of a plate PSD
- Main doc: `Layer 1` = the plate photo. `Layer 2` / `Layer 3` = **page smart objects** (Multiply, 80%),
  already warped onto the photographed pages. **Top layer** (`Layer 4`, or `Layer 3` when there is only one SO) =
  the image to place. It often extends past the canvas.
- Each page SO is a flat page, usually **2952×4146** (one landscape variant is 4749×2952). Template variants:
  1. **Text page**: `Group 1` → paper texture (Vivid Light, top), header (point text), body (paragraph text), `Layer 1`.
  2. **Plate page A** (`Group 6` + `Group 1`): Group 6 = paper texture (Vivid Light), page number, body, header,
     `Layer 3` (Hard Light grain, **clipped**), `Rectangle 1` (solid fill = the plate **window**), `Layer 5` / `Border Mask`
     (opaque white sheet with a hole 12px inside the rectangle). The **image lives in `Group 1`**
     (`311911rg` = old picture) below, showing through the window.
  3. **Plate page B** (`Group 7 copy 2` / `Group 3 copy 2`): same idea in one group. Top to bottom: grain (clipped), Rectangle,
     mask (`Layer 5`), sometimes a Hue/Sat, then the **image layer at the bottom of the group** (`Layer 13`, `Layer 11`…).
     Other hidden `Group N`s hold old versions; ignore them.
- **Identify the image slot by rendering, not by name.** Names like `Layer 3`/`Layer 4` mean different things in different docs.
  `Layer 4` inside an SO is the paper texture, not a picture.
- Text conventions: Alegreya-Regular 75px, black, justified with hyphenation, line pitch ≈95px. Text column x≈403–2547
  (centre ≈1476). Header baseline y≈278 (centred). Verso page number left-aligned at x≈342. Recto page number right-aligned
  62px right of the column. Body box from y≈366–387 down to ≈3846. Captions: Alegreya-Italic 62px, centred, about 100px
  under the plate.

## Workflow (per doc)
1. **Inspect** (`scripts/inspect.jsx`): dumps the layer trees, opens every page SO (they stay open as `Layer N.psb`), and writes
   previews. Tile them with `scripts/sheet.py` and look at them. Decide which SO is the plate page, which page is verso/recto
   (compare the SOs' x-bounds in the main doc), and what the image actually shows.
2. **Process the image** in a working doc (`BP.makeProc(main, tag, keepColor)`):
   - It must keep the **full pixels** (`revealAll`): merge/flatten clips to the canvas and loses the parts that extend past it.
   - **Crop** mounts, collector stamps and scan borders (find the edges from row/col luminance means with numpy on a PNG export).
   - **Desaturate** B&W engravings, drawings and washes. Keep colour paintings in colour.
   - **White point (required):** the whitest part of the image must be pure white so it doesn't discolour the book
     (it multiplies onto the paper).
     - B&W with a clean border or highlights: `adjustLevels(0, L99.5, 1, 0, 255)` (luminance 99.5th percentile).
     - Paper-dominant images (vignettes, pages on tan paper): set the white point a bit below the paper **median** so all the
       paper clips (e.g. median 185 → 182, median 203 → 198, optional black point 25).
     - Colour: per-channel white points (`doc.activeChannels=[ch]`, each channel's 99.5th pct), then restore `componentChannels`.
     - Check: pure-white fraction > 0 and 99th percentile ≈ 253–255 on every channel.
3. **Choose the plate geometry `R`** in SO pixels. Prefer reshaping the window to the image's aspect ratio
   (cover-fit crops at most about 5–10%). Images with their own frame or printed captions should not be cropped, so match the
   window's aspect to them exactly. Leave about 100px under the plate for a caption, and keep the plate on the text column centre.
   On horizontal-page book shots, also follow rule 8 (gutter margin, use the full page width).
4. **Place** with `BP.place({so, proc, grp, old, oldGrp, rect, mask, R})`. It inserts the image above the old one (old hidden,
   not deleted), reshapes the rectangle, cover-fits the image, and recuts the mask hole.
   - Pull the image **out** of any clipping chain. If you move or ungroup a layer next to the clipped grain layer, re-check that
     the grain (`Layer 3`/`Layer 4`, Hard Light) is still `grouped=true`. Unclipped, it floods the page with noise.
5. **Text**:
   - Headers (rule 7: always rewrite them, never a `bannedHeaders` title): verso = book title, recto = chapter title. Page numbers: verso even (left), recto odd (right). Add a recto
     number if it's missing (`BP.rectoNumber`).
   - Caption under each plate (`BP.caption`). Insert it below a **non-clipped** layer (e.g. the header), never next to the clipped
     grain, or it becomes part of the clipping chain and disappears.
   - Body text must **run to the bottom of every full text page** (the box cuts the overflow mid-sentence, as in a real book).
     Too-short text looks fake; add paragraphs until it overflows.
   - Text on the plate page goes above or below the plate: move or resize the box with `BP.setBox(layer, top, bottom)`.
     Don't pad with empty `\r` lines unless the template already does.
   - Spreads must flow: the left page's last line continues on the right page. Render, read where the left page's text
     actually ends, then start the right page there (mid-sentence is fine). Alternatively end the left page on a paragraph.
   - Write original prose in an older literary register (commentary on the plate, or a retelling of the scene) that fits what the
     image shows. Use `BP.sq()` for curly quotes and em dashes. Stay factually accurate about real works (C.S. Lewis, Shakespeare, Grimm).
6. **Verify**: render every touched SO (`BP.preview`), tile them, and look. Check that the plate is visible, the grain is clipped,
   no text overlaps the plate, captions are visible, pages are full and look like real formatted book pages (rule 4), and the
   layers are grouped and named so the `CLAUDE – …` and `ORIGINAL – …` groups toggle cleanly (rule 5).
7. **Finish**: `so.save(); so.close()` for each SO (this updates the main doc). Hide the main doc's top source layer (don't delete
   it). Close the `proc_*` docs. Render the main composite and check it. Then **save the main PSD** (`doc.save()`) right before exporting (rule 6);
   if it's too large for PSD, save a same-name `.psb` and move the old `.psd` into `A. Old(psd)` (rule 6), then export.
