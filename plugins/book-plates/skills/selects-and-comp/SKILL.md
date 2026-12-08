---
name: selects-and-comp
description: "For an edit with no book shots yet: pick a blank book-shot nest for every image on the image track, place them on the book track, then composite them all (Part B = comp-timeline). Old trigger phrase: \"Begin Super Duper Composite Full Automation\"."
argument-hint: "<sequence> <image track e.g. V9> <book track e.g. V11>"
---

# Selects + composite (was "Super Duper Composite Full Automation")

Arguments: $ARGUMENTS (sequence, image track, book track). If any is missing, ask.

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

The whole job from an edit that has **no book shots yet**: pick a blank book-shot nest for every image (the "selects"), put them on a track,
then comp them. Part A is new; Part B is /book-plates:comp-timeline (`$BPP/skills/comp-timeline/SKILL.md`) run on the result. Run end to end without
stopping, except for the cases in "When to stop and ask" (all sections).

**Inputs from the user (given with the command).** Use exactly these and never detect or substitute your own:
1. **Sequence:** the timeline to work on (e.g. `HOC_NAR01_L06_PIC-LOCK_1.2`).
2. **Image track:** the video track holding the images to grab (e.g. `V9`).
3. **Book track:** the (usually empty) video track to put the selected book shots on (e.g. `V11`). It must be above the image track.

If any is missing or doesn't exist, ask first. If the book track already holds clips in the image slots, ask before overwriting.

**Tools:** `$BPP/scripts/pipeline/` (see `$BPP/reference/tools.md`). Start with `export BP_S=<scratchpad>/run BP_LESSON=L0x; $BPP/scripts/pipeline/setup.sh`.
`BP_VFX` and the other course values come from `book-plates.json` automatically (`pr.sh` also passes the VFX root to Premiere). For
`pr_bump_selects.jsx` set `$.global.__BRPROJ` to config `brollMasterProject`.
Premiere scripts run as `pr.sh '{proj:"L0x_MASTER",seq:"<seq>",img:<n>,book:<n>,lesson:"L0x",out:"'$BP_S'/"}' <script>.jsx '<extra js>'`.

### Part A – Selects
**A0. Context.** Find the project holding the sequence (`app.projects[i]`, never a B-Roll/library project; the B-Roll master is open as the
*source* of blank nests). Lesson code from the sequence/project name. `pr_dump.jsx` → `dump.json`: every clip on the image and book tracks
(times in ticks, media path, `disabled`, Motion).

**A1. Slots.** Every still on the image track (`.jpg/.jpeg/.png/.tif/.tiff/.webp`) is a slot. Merge consecutive pieces of the same file (razor cuts)
into one slot. Skip adjustment layers (`ZOOM`, `Adjustment Layer`), `Graphic` clips and anything without media, and list what you skipped.
Disabled stills still get a slot (see A5).

**A2. Look at the images and at how the edit frames them.** Thumbnail every image (`sips -Z`, `grid.py`). Read each clip's Scale/Position and
render the framing (what part of the image the 3840×2160 frame shows: frame px → image px = `(X − px·3840)/s + w/2`). Note what the shot
emphasises: the whole picture, a face, a detail (L06: the Calormen corner of a map, Mercury's winged sandals, an inscription). This drives
the book-shot choice now and the plate placement in Part B.

**A3. Reuse check (before choosing anything).** For every image, find out whether it was comped in an earlier lesson. Do it the
same way as S3 in /book-plates:comp-timeline:
- Grep the gunzipped earlier `…_L0x_MASTER_*.prproj` XMLs for the file stem.
- Check the Books/topics tables.
- **Look** at thumbnails of every earlier `BC_Exports/L0x/*.png`. Name matches alone are not proof. The same file can sit in a project
  without having been comped, and a comp can carry another name.

Confirm each candidate visually against the earlier export (side by side). If it was comped, its slot gets that earlier nest as a copy
`<BC>_1` (import it from that lesson's project with its PNG already on V2, Multiply 17/4; see A4). If it's the same picture with a different
crop or colouring, ask.

**A4. Choose a blank nest for every other image.** The candidates are the BC nests in the B-Roll master's `B-Roll - Selects <Lesson>` sequence
(if it doesn't exist, clone the previous lesson's Selects with `br_selects.jsx`, `nestsOnly:false`; see /book-plates:broll-master step R7). Its section markers (Horizontal / Vertical Blank Pages) tell page orientation.
Thumbnail the plates (`BC_Plates/B-Roll/BC_XX.tif`, centre quarter = what a 100% nest shows: `sips -c 2160 3840`).
- **Orientation follows rule 10 (measure w/h).** Only clearly landscape images (w/h ≥ 1.25: maps, panoramas, wide charts) go on
  horizontal-page shots. Portrait, square and near-square images (w/h < 1.15) **always** go on vertical-page shots, and 1.15–1.25 is
  judged by content. Write each image's w/h into `plan.json`'s notes and check every horizontal pick against it before importing.
  When you comp a horizontal pick, follow rule 9 (one centred plate, text on the other page).
- Follow precedent where it helps (charts on the earlier chart shots, colour paintings where colour worked before), and avoid
  shots with stains or shadows in the visible part.
- One nest per image. The same image used twice gets the same nest. Never give two different images the same nest, and don't reuse a
  nest name that A3 already took as a `<BC>_1` copy.
- Never pick a nest whose PSD is a user's own design (title pages, cover pages, `BC1A–BC6A`, files with no plate template). If one slips
  through (L06 BC_36), comp it in a copy `BC_XX <Lesson>.psd` and leave the user's file alone.
- Check that each nest is at least as long as its slot.
Write the plan to `$BP_S/plan.json`: `[startTicks, endTicks, image, nest, "new" | "reuse L0x BC_YY (png)"]`.

**A5. Bring the nests in and place them.**
- Get each nest's `<Sequence ObjectUID>` from the source project's XML (`uids.py <xml> BC_09,BC_10,...`). Import with
  `pr_import_seqs.jsx` (`$.global.__JOBS=[[projectFile, uid, newName, nameInSource]]`). Blank nests keep their name; reused ones become
  `<BC>_1`. They land in `04_NESTS/BC Book Shots`. Check the report: blank nests have V2 empty, reused ones have their PNG at Multiply 17/4.
- `pr_place_slots.jsx` (`$.global.__PLAN=[[startTicks,endTicks,nest],...]`) overwrites each nest onto the book track, in point 0, exactly
  the slot length, centred, at **Scale 50%** so the whole 8K plate is in the 4K frame (user's default, 2026-11-18: the user reframes
  the book shots afterwards). The script sets the scale itself (`$.global.__SCALE` overrides it) and reports it per clip. This applies to
  blank nests and reused `<BC>_1` copies alike. It also deletes the silent nest audio dropped on the audio track with the book track's
  index. Check the audio counts match before and after.
  Because the framing is provisional, comp the subject into the page's sharp area (rule 1) rather than into whatever the 50% frame
  happens to show. Before Part B, re-dump the Motion (`pr_dump` → `motion_from_dump.py`) in case the user has already reframed.
- `pr_mirror_disabled.jsx`: book shots over disabled images are disabled too, so the cut plays as before.
- Verify: `pr_frames.jsx` with `$.global.__SUB="cut0"` (book-track mid-frames). Reused comps must render printed and in frame. Blank nests
  must show a clean page. These cut0 frames are also the focus frames for Part B (`focus.py`).
- **Mark the picks in the B-Roll master** (user's standard step, confirmed 2026-11-18): in `B-Roll - Selects <Lesson>` (the sequence the nests came
  from), move every **blank nest** picked in A4 from V1 up to V2 at the same time, in/out and Motion, so the user can see later which ones were used.
  Run `$BPP/scripts/pipeline/pr_bump_selects.jsx` via `pr-run` with `$.global.__SELSEQ="B-Roll - Selects L0x"; __SEL=[...]; __FROM=0; __TO=1;`
  (always set `__FROM/__TO`: globals persist between runs). It removes the silent audio the overwrite drops and reports counts. Check V2 lists exactly
  the picks and V1 lost exactly that many. If a pick is swapped out later, move the old nest back down (`__FROM=1; __TO=0`) and the new one up.
  Reused `<BC>_1` copies aren't in the selects sequence; leave them out. Don't save the B-Roll master.

**A6. Note the selects** in a short "L0x book-shot selects" paragraph in `COURSE_LOG.md` (slot → nest, reuses).

### Part B – Composite
Continue straight into /book-plates:comp-timeline (`$BPP/skills/comp-timeline/SKILL.md`) **with the book track from Part A** and the same image track. S0/S1/S2 are
already done (the pairing is `plan.json`), and so is S3 (the reuses are placed with their PNGs). Go to S4 for the `new` rows:
- `srclist.txt` = `nest|image path` per new nest.
- `pr_dump.jsx` → `python3 $BPP/scripts/pipeline/motion_from_dump.py dump.json` (writes `motion.json`; the user may reframe book shots
  between steps, so always use the current Motion), then `focus.py` in `$BP_S`.
- Per PSD: `ins.sh TAG "subject"` (tree + SO corners + focus band in SO px, Motion-aware), then write the spec (L4.dup → L4.plate → texts),
  render, look, fix, then `done.sh TAG <SO docs>` (save SOs, save PSD/PSB, export, ship to `BC_Exports/<Lesson>` versioned, close).
- Then `pr_place_pngs.jsx` (imports `BC_Exports/<Lesson>` into `04_VFX/BC_Exports <Lesson>` and puts each PNG on its nest's V2 at
  Multiply 17/4; reused `_N` copies are left alone). Then verify with `pr_frames.jsx` and `$.global.__SUB="verify"` (all uses), tile, look,
  and report as in S5 and step 5, plus the selects table. Don't save the Premiere project.
