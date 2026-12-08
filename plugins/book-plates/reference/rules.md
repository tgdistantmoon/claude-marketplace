# Book-plate RULES (from the user; always follow)

The goal is to take a dropped-in image (the **top layer** of a plate PSD) and make it look printed in the
filmed book: place it in the page smart objects, keep the layout feeling like a real book, write plausible
accompanying text, and update the headers and page numbers.

Bridge and ExtendScript notes: `photoshop.md`, `premiere.md`. Per-document workflow: `plate-workflow.md`. Hard-won fixes: `gotchas.md`.
Scripts: `tools.md`. Run Photoshop code with `ps-run file.jsx` / `ps-run -e '...'`. Put renders and temp files in the session
scratchpad, never in the project folder or the VFX root.
Course-specific facts (paths, project names, lesson history, the Books/topics tables) are in the project's `book-plates.json` and
`COURSE_LOG.md`, not here. Where these rules give HOC_NAR01 (Narnia) examples, they are examples of what went wrong or right.

1. **The image's subject must sit in the in-focus part of the filmed page.** The picture is the subject of the shot. Before choosing
   the layout, look at the plate photo (`Layer 1`) to see where the focus plane lands on the page, and put the image there. Faces
   especially must be in focus. Cropping the image is fine (the camera crop or the window can cut it) as long as the subject is in focus.
   **Never put the text where the focus is**, with the picture pushed into the soft or out-of-frame part of the page.
   How to find it: read the page SO's corners (Action Manager `smartObjectMore` → `nonAffineTransform` = TL,TR,BR,BL in
   main-doc px), build a homography SO→main, and map back (a) what the edit shows: the nest's Motion in the Premiere sequence
   (e.g. 8K nest in a 4K timeline at 100% shows the centre quarter); and (b) where the photo is sharp (look at grain and printed text at 100%).
   Then place R so the faces/subject land inside that region.
2. **Full-page plates are allowed.** If an image works as a whole page, make it fill the page (plate on its own, caption optional).
   When you do, make the facing page make sense with it: text about the plate, or a matching header and page numbers.
3. **Never overwrite exports.** When exporting PNGs (or any deliverable) and a file with that name exists, write a new version
   (`BC_20_v02.png`, `_v03`…) and point Premiere at the new file (import it, replace the clip in the nest). Don't delete or overwrite
   the old file.
4. **Every page SO must look like a fully formatted book page.** No page should look half-empty or unfinished. If the plate
   sits low (or high) on the page to keep the subject in focus (rule 1), fill the rest of the page with real book furniture:
   body text above/below the plate, a chapter heading or chapter number, a drop cap or ornamental rule/fleuron, a caption, a
   "PLATE IV"-style label, running header and page number. Leave the margins a real book would have, and no large blank areas.
   Before finishing a page, render it and ask yourself: "would this pass as a scanned page from a printed book?"
5. **Keep the layers organized so every change can be toggled.** Inside each SO, put everything you add or change in a clearly
   named group, e.g. `CLAUDE – Plate (BC_20 Toolshed)` (image, rectangle, mask), `CLAUDE – Text` (headers, page numbers, body,
   captions, ornaments), and keep the replaced originals in `ORIGINAL – …` groups (hidden, not deleted). Name each layer by what it
   is (`Header – verso`, `Page no. 118`, `Caption`, `Body – continues from verso`), never leave `Layer 17` / `copy 3` names on
   your own layers. Turning one group off and the `ORIGINAL` group on should restore the old page. Keep clipped layers (grain)
   working: never put a group between a clipped layer and its base. In the main doc, name the hidden source image
   `SOURCE – <subject>`.
6. **Save the PSDs right before exporting.** After compositing and verifying (SOs saved and closed), save each main PSD in place
   (`doc.save()`), then export. If the save fails because the file is too large for PSD (2 GB / 30,000 px limit, or Photoshop
   asks for PSB), **save it as a PSB with the same name in the same folder** (`BC_15.psd` → `BC_15.psb`, Large Document Format via
   Action Manager `save` with `largeDocumentFormat`), check the `.psb` exists and is non-empty, then **move the old `.psd` into the
   `A. Old(psd)` folder** next to it (`<VFX root>/BC_Psd/B-Roll/A. Old(psd)/`; create it if missing). Never delete the old PSD, and if
   a file with that name is already in `A. Old(psd)`, add `_v02`, `_v03`… instead of overwriting. If a `.psb` with the same name already
   exists, save to that `.psb` (it is the current file). Report every PSD→PSB conversion.
7. **Always change the headers. Never use the course's generic titles** (`bannedHeaders` in `book-plates.json`; for Narnia
   "Narnia Explained" / "Narnia Explored").** Replace every running header on every page
   you touch, including headers left over from the template. Write a header that fits that page's content: a plausible book title
   on the verso and a chapter title on the recto, both about the plate's subject (e.g. *The Ordered Heavens* / *Mars*,
   *Shakespeare's England* / *A Midsummer Night's Dream*). Don't use a generic course title, and don't copy an old header
   just because the course log lists it. After rendering, read the header text back from every touched SO and confirm that
   none of them contains any `bannedHeaders` string.
8. **Horizontal book shots: respect the print margin at the spine, and use the whole page.** (User feedback 2026-11-18.)
   This applies to **horizontal-page book shots** (the "Horizontal Blank Pages" sections in `B-Roll - Organized` /
   `B-Roll - Selects`). **Vertical-page comps have been fine. Keep doing them exactly as before; this rule doesn't change them.**
   On horizontal shots the earlier comps made two mistakes: plates and text pushed up against the spine, and everything bunched
   on the spine side of the page, leaving the rest of the page under-used.
   - Keep a realistic **gutter margin** on the spine side, at least as wide as the outer margin. Never let a plate, caption or
     text line creep into it to reach the focus band. Work out which SO edge is the spine from the main doc and the cut, not by assumption.
   - Keep everything inside the template's text block (its column and body box). That block is the print margin. Only the
     running header and page number sit outside it.
   - **Fill the page margin to margin.** Plates should use most or all of the column width, and text should fill the rest of the
     block. Don't shrink the plate and slide it toward the spine to hit the focus band. Crop the image, or reposition it inside a
     larger plate, so the subject lands in the sharp area while the layout stays balanced across the page.
   - Before finishing a horizontal comp, check the render: the gutter and outer margins match the template, nothing is in the
     gutter, and the outer part of the page isn't left empty.
9. **Horizontal plate pages: one centred plate, never image + text column side by side.** (User feedback 2026-11-19, L08.)
   In L08 the horizontal comps BC_48, 45, 50, 35, 42, 44, 31 (and 43) put the plate on one side of the landscape page and a narrow
   column of body text beside it. **That is wrong.** "Use the whole page" (rule 8) means a large plate, not a plate plus a side column.
   The correct layout (L07 BC_42 / 43 / 30 / 31 / 48, which the user accepted):
   - The plate is **centred horizontally** on the page (on the centre of the template block `[342,279,4407,2671]`, x ≈ 2375) and sized
     as large as the block allows (to the full block height minus label and caption). The subject still goes in the sharp band
     (rule 1): crop the image or slide it inside the window, **don't slide the window off centre**.
   - Above it: a `PLATE LXX` label (or the running header). Below it: a centred italic caption. Nothing to the left or right of the plate.
   - **No body paragraphs on the plate page.** If the shot shows a second (lower or facing) page, the body text goes there, as a normal
     full text page (with header and page number).
10. **Choose the page orientation from the image's aspect ratio (w/h) when making selects.** (User feedback 2026-11-19, L08.)
   **Only clearly landscape images go on horizontal-page shots.** Portrait, square and near-square images go on **vertical** pages,
   even when they're technically a little wider than tall. Measure the image (`sips -g pixelWidth -g pixelHeight`); after cropping
   mounts and borders, use the aspect ratio of the actual content.
   - w/h **< 1.15** → vertical page. No exceptions.
   - 1.15–1.25 → judge by content (a wide map or panorama goes horizontal; a roundel, a figure or a sheet with a tall subject goes vertical).
   - **≥ 1.25** → horizontal page.
   L08 mistakes: `Lucas_van_Leyden…Gethsemane…jpg` (1.00) on BC_44, `F10.v._Drawing_of_planisphere_NLW_MS_735C.png` (0.85) on BC_35,
   `972834il.jpg` (0.81) on BC_50, `42877dr.jpg` (0.85) on BC_45, `31761dr.jpg` (0.96) on BC_48. These are all portrait or square
   and were put on horizontal pages, apparently because the vertical nests were running out. If vertical nests run short, use the
   ones you were avoiding (light stains, short nests) before you put a portrait image on a horizontal page, and say so in the report.
