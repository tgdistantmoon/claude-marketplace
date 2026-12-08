# Gotchas learned on HOC_NAR01 (apply to every course)

Collected lesson by lesson; the lesson tags say when each was learned, not that it only applies there.

## Gotchas (2026-11-13 batch)
- The paper-texture layer (`Layer 4`, Vivid Light) in plate SOs has a **hole cut where the old window was**. When the window moves
  or grows, clear `Layer 4` inside the new rectangle, or the texture turns the image into heavy noise (very visible on colour/midtones).
- `layer.duplicate()` then `orig.visible=false` did not stick for text layers. Hide the "(original)" copies in a separate pass and verify.
- The mask (`Layer 5`) doesn't always cover the area outside the window, so keep the image inside R (clear outside R if you scale it up).
- Exports for Premiere: overwriting a PNG that Premiere has open on the TARS share can **truncate** it (renders black under Multiply).
  Overwriting is also against rule 3. Export a new versioned file (`_v02`), decode-check it with PIL, import it, and swap it into the nest's V2
  (then set Multiply 17/4 again).
- Premiere Multiply = Opacity `properties[1]=17` **and** `properties[2]=4` (Normal is 18/0).

## Gotchas (2026-11-13 L01 batch)
- **Target SO = the one directly below the dropped image in the main stack.** With stacked loose sheets (BC_52) the SO listed
  first may be masked down to a sliver; the user's image sits right above the sheet they mean.
- After `keep()`-style duplication, the "(original) …" copy sits **above** the live layer, so `BP.body(g)` returns the hidden
  original. Skip names starting with "(original)" when looking up layers for later edits.
- Setting `.visible` needs the doc frontmost (`app.activeDocument = doc` first).
- Make crops idempotent: a script that fails halfway leaves earlier docs already cropped, and a rerun crops them twice.
- The focus band in these plates is a narrow horizontal stripe through roughly the middle of the frame (main y ≈ 1800–2650).
  Sizing plates so the subject sits on it often means smaller plates placed lower on the page, or cropping the image.
  On horizontal-page book shots, don't shrink the plate toward the spine to do this; crop or reposition instead (rule 8).
- Faint wash/pen drawings (ceiling, Rossetti, Saturn) need a black-point stretch after the paper white point, or they vanish under Multiply.


## Gotchas by lesson

**Pipeline bug fixed (2026-11-19):** `L4.finish` / `L4.reopen` used to close *every* open `.psb` without saving, including a main plate
PSB the user had open (`BC_42.psb` was closed this way). They now close only page-SO edit docs (`L4.isSOdoc`: a `.psb` in the
Photoshop temp folder, never anything in `BC_Psd`). Never close a document you didn't open.

BC1A-style user PSDs: the page SO is a flat, un-warped rectangle with the user's own layers (no template text), so build the page from scratch at the SO's scale
(template sizes × SO width / 2952: 54px body / 68 leading, 45px caption for a 2121-wide SO).

L06 re-comp gotchas:
- The scratch disk is **case-insensitive**: `bc1a_l1.jpg` overwrote `BC1A_L1.jpg`. Use distinct names for renders.
- Nests can lack a V2 track (BC1A) or hold the user's own clip on V2 (BC_39: a shifted R3D copy). Add a track with QE and put the PNG above it, with
  the same Motion as the clip it prints on. `pr_place_pngs.jsx` now adds V2 if missing and skips clips without a projectItem (ZOOM adjustment layers crashed it).
- A cut frame can come out blown out/thresholded from `exportFrameJPEG` (BC_39 the first time); re-export before trusting it, and measure focus on the PSD's `Layer 1` instead.

L06 gotchas:
- `L4.dup` → `L4.unc` strips " copy" from **every** child name, so a layer really called `Layer 1 copy` (BC_23's mask) becomes `Layer 1`. Look layers up by the stripped name.
- Some templates (BC_10) carry a **layer mask** on the plate mask and paper texture that hides the old window area; the new window then lacks its white 12px border there. `L4.plate` now drops those masks (`L4.dropMask`) in the CLAUDE copy.
- Several PSDs had a stale source left visible in the main doc under a plain name (BC_32 `Layer 4` = Crane Snow-White, BC_48 `Layer 4` = Cellarius). `finish` only hides `SOURCE…` layers, so rename them `SOURCE – … (L0x)` first.
- Page groups can hold several stacked old `CLAUDE – Text` groups (BC_18, BC_37) under the mask; delete all but the live one in the copy, or old text shows through a moved window.
- Some text templates won't start a paragraph that can't fit, leaving blank lines at the foot; extend the last paragraph instead of adding one.
- `finish` now falls back to Large Document Format (`BC_XX.psb`) when the PSD save fails, and `fin.sh` moves the old PSD to `A. Old(psd)`.

L07 gotchas / tools:
- **Find focus with 100% crops** of the plate TIFF: `python3 $BPP/scripts/pipeline/crops.py BC_XX x1,x2,.. y1,y2,..` (in `$BP_S`), look where the paper grain is crisp, then
  `pts.py BC_XX "Layer 2" x,y ...` maps main px → SO px (`-i` for SO → main) using `corners_BC_XX.txt`. `sogrid.py BC_XX "Layer 2"` draws the SO grid on the plate.
  The row-Laplacian `focus.py` and block-sharpness maps get fooled by paper wrinkles and the printed text on lower pages.
- **Landscape plate pages (4749×2952): the template print block is `[342,279,4407,2671]`** (the original `Rectangle 1` of `ORIGINAL – template`). The SO bottom is the spine.
- **Paper-texture holes are often far larger than the old window** (earlier lessons cut holes under text areas too). Check with `texalpha.jsx`
  (`$.global.__TA={so,grp,out}` → PNG whose alpha = texture coverage) and patch from the intact margins with `L4.selfPatch`. In `selfPatch`, the copy is
  *moved by* (dx,dy), so a pixel at x comes from x−dx: use dx>0 to fill from the left, dx<0 from the right.
- Toned-paper colour drawings: per-channel white points turn tan paper blue. Use `proc:{color:true, lum:true}` (luminance white point), then desaturate a copy at 50% if too orange.
- `pr_place_pngs.jsx` skipped every nest: its reuse test `/_\d+$/` matched `BC_42`. Now `/^(BC_\d+|BC\dA)_\d+$/`.
- `$.global.*` values persist across Premiere runs (`__SKIP`, `__FROM/__TO`): always set them explicitly.
- Paper-dominant sheets (Schongauer): `proc.pct` ≈ 0.6 puts the white point just under the paper median.

L08-fix gotchas:
- Check every nest PSD for **user layers sitting on top of the page SOs** (plain names, `-wonder` upscaler suffixes, opaque white sheets) before
  comping. If they're there, comp in a `BC_XX <Lesson>` copy. After stashing layers in a hidden group, re-hide it before rendering: it came
  back visible after `L4.dup`.
- `pr_place_pngs.jsx` skips nests whose V2 isn't empty, so a versioned re-export (`_v02`) needs a manual swap: remove the old V2 clip,
  overwrite the new PNG, Multiply 17/4.

L08 gotchas / tools:
- `importSequences` imports into the **frontmost** project; mid-batch the frontmost switched to the L04 master and 23 nests landed there (root of `HOC_NAR01_L04_MASTER_1.1`, left in place, project not saved). `pr_import_seqs.jsx` now re-activates the target and aborts if `app.project` isn't it.
- `L4.dup` now purges nested `ORIGINAL…`/`(original)…` layers inside the CLAUDE copy (they came out visible); `L4.reopen(tag,[mainLayers])` discards SO edits for a clean rerun.
- `L4.run` spec additions: `patches` (selfPatch list), `texcopy` (patchTex from another open SO), `paras` (new paragraph boxes), `proc.fills` ([x0,y0,x1,y1,dx,dy] shifted-copy patch, e.g. stamps; source pixel = x−dx), `adds[].just` as a string. Order: plate → patches → texcopy → texts → body → adds → paras → ren → **del** (del runs last, so never delete a name you just added).
- `texalpha.jsx` takes `layer` for texture layers not named "Paper texture".

L09 gotchas:
- A reused nest can be shorter than its slot (BC4A_1: R3D 18.35s vs a 24.1s slot). End the book clip on the nearest razor cut inside the nest length and report what's left uncovered.
- Every main doc still had the previous lesson's SOURCE layer saved visible; `L4.finish` hides it, but check the main render.
- The `ins.sh` summary hides `vis=false` lines, including hidden `ORIGINAL…` group headers, so their children look nested in the live group. Read the full `r/BC_XX_tree.txt` before deleting anything.
- Running the comps through sequential subagents (one batch at a time, never two in Photoshop at once, because `finish` closes other SO docs) worked for 23 PSDs; review each batch's renders before the next.

Older exports can hide under other names: the L01 exports `BC1A`–`BC5A` are reused images (BC2A = Apian, BC4A = Cellarius). To find a repeat, thumbnail the earlier `BC_Exports/L0x` PNGs and look, rather than relying on the table.

L05 gotchas:
- No PSDs were open: open each `BC_Psd/B-Roll/<nest>.psd` yourself, one at a time (open → place source → composite → save → export → close).
- `L4.setText` looks a layer up by its *current* name; after a rename the next call fails, and if the run's output is suppressed the failure goes unnoticed. Never pipe composite runs to /dev/null.
- Plate SOs often have two top-level groups with the same name (page group + image group). Rename the image group (search from the end of `layerSets`) before duplicating.
- When moving a plate, patch the texture hole it leaves with `L4.patchTex` (copies texture from a full text-page SO).

L04 gotchas:
- **Compute the visible band before placing**: visible nest y = 2160 ± 1080/scale around the position, then map main-doc y into SO y via the SO's main bounds. BC_19 / BC_37 / BC_11 / BC_09 / BC_20 / BC_52 / BC_10 only show the top or middle of the page; v01 of BC_19/BC_37 had the plate out of frame.
- Premiere may have several projects open; `app.project` is whichever is frontmost. Address the target via `app.projects[i]` by name. `p.openSequence()` makes that project active for QE.
- `L4.dup` (group duplicate): child names get " copy"/" copy N" (strip them); hidden "(original)" layers can come out visible, and occasionally the hide of the old group doesn't stick. Force-hide every `ORIGINAL…` group before saving the SO.
- Old L03 plate groups can contain a Hue/Saturation **desaturate** layer (BC_50, BC_49, BC_43); delete it for colour images.
- Text-layer names are truncated to 63 chars; look layers up by the truncated name.
- Two-sheet user PSDs: the SO listed first may be the masked back sheet (BC6A); replace the front sheet.
- `overwriteClip` of a nest into V14 again dropped a silent clip on A14; removed.
- Find the focus band by **measuring the cut frame** (row-wise Laplacian mean on an exported frame), not by estimating from the nest scale: V12 `ZOOM` / V20 rack-focus layers change what is sharp. Put faces in the highest-scoring rows.
- Before shipping, look at the **exported PNG itself** at full size (not only the SO renders). A stray layer (BC_06) only showed up there.

L03 gotchas:
- `inspect.jsx` (selecting an SO) makes hidden main-doc layers visible; restore visibility before saving (BC_14's hidden Paradiso SO got saved visible once).
- Premiere: `overwriteClip` of a nest into the main timeline lands ~1 frame short of a set out point (leaving a sliver of the old clip) and drops a silent audio clip on an audio track (A14 here); remove both. Set `projectItem.setInPoint/OutPoint` first or a long nest overwrites the next clip. Editing a nest can switch `activeSequence` to it; address the main sequence by name and `openSequence` it back.
- `app.project.importSequences(otherProj, [id])` copies a nest (with LUT'd clips) from another project; the id is the XML `<Sequence ObjectUID>`.
- Two different nests can share a name (BC_50 on V13 and V14): target by `projectItem.nodeId`.
- The L03 project has **three root bins named `04_VFX`**; the real `BC_Exports L03` (all plates) is in the first one. Search all
  of them before creating a bin.

L02 gotchas: nests are 8K at 100% in a 4K timeline, so only the centre quarter shows (check nest Position: BC_06 is shifted). `L2.finish` must also hide stray Normal-blend SOs in the main doc (BC_29 had a visible old source SO). `getSettings()` can hang the Premiere bridge; retry later.

- Patching the paper texture (`Layer 4`, Vivid Light) where an old window was: duplicate the *original* texture, set the copy to **Normal** before `merge()` (merging a Vivid Light layer onto Vivid Light composites it and blackens the patch), and patch ~60px beyond the old hole (its worn edge marks extend past the window). `BP.makeProc` duplicates `layers[0]`, which is wrong when a user SO sits above the dropped image; duplicate the image layer explicitly.
- `so.save()` needs the SO to be the **frontmost** doc (`BP.doc(name)` first), or it throws and the main PSD saves/exports without that page.

Tip: the edit's own clip names (stills on upper tracks over the nest) often name the source image exactly; check them before writing captions.
