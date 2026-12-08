---
name: comp-timeline
description: "Timeline-driven compositing: for every book-shot nest on the named book track, comp the image under it (named image track) into its plate PSD, reuse earlier-lesson comps as nest copies, export, Multiply into the nests and verify. Old trigger phrase: \"Begin Super Composite Full Automation\"."
argument-hint: "<sequence> <book track e.g. V14> <image track e.g. V11>"
---

# Composite from the timeline (was "Super Composite Full Automation")

Arguments: $ARGUMENTS (sequence, book track, image track). If any is missing, ask.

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

This is the timeline-driven version of the pipeline above. **The Premiere edit decides the work, not what's open in Photoshop.** Every book-shot nest
on the named book track gets the image under it (on the named image track) comped into its PSD. Any image already comped
in an earlier lesson reuses the earlier comp as a nest copy. Steps 2–5 of /book-plates:comp-open-psds (`$BPP/skills/comp-open-psds/SKILL.md`) and all RULES still apply.
Run end to end without stopping, except for the cases in "When to stop and ask" (both sections).

**Inputs from the user (given with the command).** Use exactly these and never detect or substitute your own:
1. **Sequence:** the name of the timeline to work on (e.g. `HOC_NAR01_L05_PIC-LOCK_1.3`).
2. **Book track:** the video track holding the BC nests (e.g. `V14`).
3. **Image track:** the video track holding the images (e.g. `V11`). It can be any track below the book track, not necessarily the next one down.

If any of the three is missing, or the named sequence or track doesn't exist, ask before doing anything. Don't guess.

**S0. Context** (as step 0 above, but use the named sequence):
- Find the project that contains the sequence (`app.projects[i]`; never a B-Roll/library project). Address the sequence by name and
  `openSequence` it so it's active for QE exports.
- Lesson code, export folder `BC_Exports/<Lesson>/`.
- Photoshop may have nothing open: open each `BC_Psd/B-Roll/<nest>.psd` yourself, one at a time
  (open → place the source as a hidden `SOURCE – … (<Lesson>)` SO → composite → save → export → close; for a PSD too large to save, keep it open and report it).

**S1. Read the two named tracks** (`seq.videoTracks[n-1]` for `Vn`): for each clip, its name, start/end, `projectItem.isSequence()`, media path and `disabled`.
- **Book track:** the targets are its nests named like plates (`BC_\d+`, `BC\dA`, copies like `BC_20_1`). Report anything else on it and leave it alone.
- **Image track:** only still images (`.jpg/.jpeg/.png/.tif/.tiff/.webp`) count. Never take images from any other track, even if something
  sits under a book shot lower down (stringouts, B-roll, old versions).
- **Sanity check:** if most BC slots have no still under them on the named image track, or the "book track" holds few or no BC nests,
  the track numbers were probably mistyped. Stop and ask.
- **Override stacks:** if the user has put a different BC nest on a track *above* the named book track at the same time (L05: `BC_02` on V15 over
  `BC_38` on V14), report it and ask which one to use, unless the user already said.
- **Disabled clips still count** (the user toggles them). To export check frames, enable them temporarily, then set `disabled` back to how
  you found it, and report it.

**S2. Pair them.**
- For each BC clip, its image is the still on the image track with the largest time overlap. Consecutive pieces of the same file (a razor cut)
  count as one image.
- If no still is there, or it's a screenshot or graphic placeholder, skip that slot and report it.
- The same image under two different BC nests is two jobs. The same nest name used twice is one PSD, so update every use.
- Before compositing, write the pairing table to the scratchpad (`slot time | BC nest (nodeId) | image file`) and check that every BC slot is
  either paired or listed as skipped.

**S3. Reuse earlier comps.** For every paired image, check whether it was already comped in an earlier lesson:
1. Match by **file name** in the earlier lessons' projects (`$BP_MASTERS/<COURSE>_L0x_MASTER_*.prproj`, config `masterProjectsDir`: gunzip
   each to an `.xml` in the scratchpad and grep). Allow for **name variants** of the same picture (`apian_cosmo.jpg` vs
   `apian_cosmo-cloud-wonder 3.5-4x.jpg`, gigapixel/crop suffixes): match on the stem, not the full name.
2. Check the Books/topics tables in `COURSE_LOG.md`.
3. **Look at the pictures.** Thumbnail every earlier `BC_Exports/L0x/*.png` (`sips -Z 500`, then tile with PIL), and compare them with the new
   images. Export names don't always say what's in them (`BC1A`–`BC5A` in L01 are reused images: BC2A = Apian, BC4A = Cellarius).
   This step found the Apian in L05 when the name search and the table both missed it.

If an image was comped before:
- **Under a different BC** (e.g. it was in `BC_33`, and now sits under `BC_12`): don't comp it again. Bring in the earlier nest as a **copy**
  named `<oldBC>_1` (or the next free `_N`). With the target project active (`p.openSequence(main.sequenceID)`), run
  `app.project.importSequences(<earlier .prproj>, [<Sequence ObjectUID>])`. Get the UID from the gunzipped XML: the `<Sequence ObjectUID=…>`
  whose own `<Name>` (just before `</Sequence>`) is the nest name. Rename the newly imported sequence, and check that its V2 has the
  earlier PNG at Multiply 17/4. Then swap it in on the book track (see "Swapping a nest in" below). If a `<oldBC>_1` already exists in the project
  from an earlier lesson, use that rather than importing a second copy.
- **Under the same BC:** don't comp it again. Make sure that nest's V2 has the earlier PNG (import it, Multiply 17/4).
- If you're not sure it's the same picture (a different crop or colouring), stop and ask.

**Swapping a nest in** (Premiere DOM; verified in L03–L05):
- Record the old clip's start, end, in point and Motion (Scale, Position).
- On the new nest's projectItem, `setInPoint(oldIn, 4)` and `setOutPoint(oldIn + duration, 4)`. Then run `track.overwriteClip(pi, start)`,
  set `clip.end` to the old end, and copy Scale and Position.
- Clean up afterwards: remove the **sliver** of the old clip left at the end (about 1 frame), and the **silent audio clip** the overwrite drops
  on the audio track with the same index (A14 for V14). Check that the audio clip counts on all tracks are back to what they were.

**S4. Comp the rest** (new images only) with the Workflow + RULES. Measure focus from the cut (exported frames, row/2D band-pass on
the nest frame, mapped into SO coordinates through the page SO's `nonAffineTransform`). Then do steps 2–4 of the pipeline above. If the user
names a specific part of an image that must be in focus (e.g. "the torches"), place exactly that part in the sharp band.

**S5. Report** as in step 5 above, plus:
- the sequence and the book and image tracks used
- the pairing table
- slots skipped (no image, or not an image)
- override stacks and disabled clips
- every reuse (`<oldBC>_1` ← which earlier lesson and PNG)

Add rows to the Books/topics tables in `COURSE_LOG.md`, including reused nests.
