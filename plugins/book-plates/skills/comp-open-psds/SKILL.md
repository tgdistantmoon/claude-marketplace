---
name: comp-open-psds
description: "Composite every plate PSD currently open in Photoshop, export versioned PNGs to BC_Exports/<Lesson>, put them on the matching nests in the active Premiere sequence at Multiply and verify in the cut. Old trigger phrase: \"Begin Composite Full Automation\"."
---

# Composite the open PSDs (was "Composite Full Automation")

## Before you start (every run)
- Plugin root (`$BPP` below): `${CLAUDE_PLUGIN_ROOT}`. Shell variables don't carry over between Bash calls, so write paths out in full
  (or start each command with `BPP="${CLAUDE_PLUGIN_ROOT}";`). The pipeline wrappers are in `$BPP/scripts/pipeline/`.
- `ps-run` / `pr-run` (Photoshop / Premiere) come from the **adobe-bridges** plugin and are on PATH. If `command -v pr-run` finds nothing,
  stop and tell the user to install/enable `adobe-bridges@distantmoon`. `$BRIDGES` below = `$(dirname "$(command -v pr-run)")/..`
  (the adobe-bridges plugin root; its `reference/premiere.md` and `reference/photoshop.md` are the Premiere/Photoshop notes).
- Run Bash from the course's **project folder** (the one with `book-plates.json`), or `export BP_PROJECT=<that folder>` in the same command.
  `python3 $BPP/scripts/bpconf.py check` must pass. If there's no `book-plates.json`, stop and tell the user to run `/book-plates:setup` first.
- Read, in full: `$BPP/reference/rules.md`, `plate-workflow.md`, `gotchas.md`, `tools.md` (all in `$BPP/reference/`), `$BRIDGES/reference/premiere.md` and `photoshop.md`, and the project's `COURSE_LOG.md` (earlier lessons, Books/topics, reuses).
- Put scratch files in your session scratchpad (`BP_S`), never in the project folder or the VFX root.
- Never save the Premiere project unless the user says so. Never overwrite or delete an export or a user's PSD.
- At the end, append what you did to `COURSE_LOG.md` (the step below says what to record) and include it in the report.

## Process

Run the whole pipeline below end to end for **every plate PSD open in
Photoshop**, without stopping for approval between steps. Only ask if something is truly ambiguous (see "When to stop and ask").
Nothing is hard-coded: work out the project, lesson, folders and nests fresh each time, because this may be a later lesson (L02, L03…),
a different course, or a different set of PSDs.

**0. Discover the context (read-only)**
- Photoshop: `app.documents` → the plate PSDs (main docs with page smart objects + a top image layer). Skip anything that isn't a
  plate PSD (loose JPGs, `proc_*`, the page SOs open as `Layer N.psb`), and report what was skipped. A main plate saved as
  `BC_XX.psb` (rule 6) **is** a plate document; treat it like a PSD (nest name = file name minus extension). When opening plates
  yourself, prefer `BC_XX.psb` over `BC_XX.psd` if both exist.
- Premiere: `app.project.name`/`path` and `app.project.activeSequence` (that's the target timeline; error if none). Never use a
  B-Roll master / plate-library project as the target. If the open project looks like one, stop and ask.
- **Lesson code:** parse `L\d+` from the active sequence name, else from the project name (`HOC_NAR01_L02_PIC-LOCK_1.0` → `L02`).
  The course code is config `course` (e.g. `HOC_NAR01`); if the names say otherwise, stop and ask.
- **Export folder:** `$BP_VFX/BC_Exports/<Lesson>/` (config `vfxRoot`). The PSDs live in `<VFX root>/BC_Psd/...`, so exports go to
  `<VFX root>/BC_Exports/<Lesson>/` (e.g. `…/03_VFX/BC_Exports/L02/`). Create it if missing. If the paths don't follow this pattern
  (different project), make a sibling `BC_Exports/<Lesson or sequence name>/` next to the PSD folder and say so.
- **Nests:** for each PSD, find the sequence(s) in the Premiere project with the **same name** as the PSD (minus `.psd`), and check
  they're used in the active sequence. Note duplicate-named nests (update all of them). If a PSD has no nest, still composite and
  export it, but report it rather than inventing a nest.
- For each nest in the active sequence, record its Motion (scale, position, keyframes) to know which part of the plate the edit shows (rule 1).

**1. Composite each PSD** (`plate-workflow.md` plus `rules.md`): inspect → choose the subject's placement from the focus
area and the edit's framing → process the image (crop, desaturate or keep colour, white point) → place it in the page SOs (clear
`Layer 4` texture inside the new window, keep the grain clipped) → text (headers, page numbers, captions, body to the bottom, spreads
flow; duplicate and hide originals as "(original) …") → fill every page so it reads as a real formatted book page (rule 4) →
organize your layers into named `CLAUDE – …` / `ORIGINAL – …` groups (rule 5) → render, verify, fix → `so.save(); so.close()` →
hide the main doc's top source layer. Look up any recurring subject in the "Books/topics" table and stay consistent with it. Check the edit for supers or
lower thirds that name the subject (e.g. "Samuel Alexander") before writing captions.

**2. Save, then export.** First save each main PSD in place (`doc.save()`, rule 6); if it's too large to save as PSD, save it as a
same-name `.psb` and move the old `.psd` into `A. Old(psd)` (rule 6). Then export each PSD as a transparent PNG with the bottom `Layer 1` hidden (turn it back on afterwards), named like the PSD.
Rule 3: if the name exists, use `_v02`, `_v03`… Export to the scratchpad first, decode-check with PIL, then copy into the export
folder (never overwrite or delete).

**3. Premiere**: import the PNGs into a bin `04_VFX/BC_Exports <Lesson>` (create it; fall back to a root-level bin if there's no
`04_VFX`). In each matching nest, put the PNG on **V2** (replace any previous plate clip there; the old project item stays in the bin),
from 0 to the end of the V1 clip, and set **Multiply = Opacity `properties[1]=17` and `properties[2]=4`** (read both back).
Check that the nest's audio tracks are unchanged.

**4. Verify in the cut**: export a frame from the active sequence at the middle of every use of every nest
(`qe…exportFrameJPEG`), tile them and look. The subject should be in focus and in frame, the plate should look printed (Multiply),
and nothing should render black (a black frame = a broken or truncated PNG). Fix and re-export as a new version if needed.

**5. Report**: per PSD: image, headers/pages, export filename, nests updated. Also list what was skipped, any assumptions
(e.g. uncertain subject identity), which PSDs were saved and which were converted to PSB (old PSD moved to `A. Old(psd)`), and that the Premiere project was
**not saved** (unless the user said to).
Add new rows to the Books/topics tables in `COURSE_LOG.md`.

**When to stop and ask**: the target looks like a master/library project, there's no active sequence, the lesson code can't be determined
and the folder naming isn't obvious, or a PSD's subject can't be identified well enough to write accurate text.
