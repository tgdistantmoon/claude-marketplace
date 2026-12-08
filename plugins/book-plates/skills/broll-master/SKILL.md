---
name: broll-master
description: "Turn a new course's book-shot stringout into the plate library: classify every shot, then build nests, TIFF plates, blank-page PSDs, B-Roll - Organized and B-Roll - Selects L01 in the B-Roll master project. Old trigger phrase: \"Begin B-Roll Master Setup\"."
argument-hint: "[stringout sequence (default: config brollStringout)]"
---

# B-Roll master setup

Arguments (optional): $ARGUMENTS

## Before you start (every run)
- Plugin root (`$BPP` below): `${CLAUDE_PLUGIN_ROOT}`. Shell variables don't carry over between Bash calls, so write paths out in full
  (or start each command with `BPP="${CLAUDE_PLUGIN_ROOT}";`). The pipeline wrappers are in `$BPP/scripts/pipeline/`.
- `ps-run` / `pr-run` (Photoshop / Premiere) come from the **adobe-bridges** plugin and are on PATH. If `command -v pr-run` finds nothing,
  stop and tell the user to install/enable `adobe-bridges@distantmoon`. `$BRIDGES` below = `$(dirname "$(command -v pr-run)")/..`
  (the adobe-bridges plugin root; its `reference/premiere.md` and `reference/photoshop.md` are the Premiere/Photoshop notes).
- Run Bash from the course's **project folder** (the one with `book-plates.json`), or `export BP_PROJECT=<that folder>` in the same command.
  `python3 $BPP/scripts/bpconf.py check` must pass. If there's no `book-plates.json`, stop and tell the user to run `/book-plates:setup` first.
- Read, in full: `$BPP/reference/rules.md`, `tools.md` (in `$BPP/reference/`), `$BRIDGES/reference/premiere.md`, and the project's `COURSE_LOG.md` (earlier lessons, Books/topics, reuses).
- Put scratch files in your session scratchpad (`BP_S`), never in the project folder or the VFX root.
- Never save the Premiere project unless the user says so. Never overwrite or delete an export or a user's PSD.
- At the end, append what you did to `COURSE_LOG.md` (the step below says what to record) and include it in the report.

## Process

Turns a new course's book-shot footage into the library the other pipelines draw from: named nests over every usable shot, TIFF plates,
PSDs for the blank pages, **B-Roll - Organized** (grouped into sections) and **B-Roll - Selects L01**. This is how the HOC_NAR01 master was built
(2026-11-13); the scripts were rebuilt and tested on a scratch project on 2026-12-07. It produces flat PSDs only: **the user adds the warped page
smart objects (text/plate templates) by hand afterwards**, so don't try to automate that step.

**Inputs.** Take them from `book-plates.json` and confirm them with the user before R0; ask if any is missing:
1. **Project:** the B-Roll master project (open in Premiere; addressed by part of its name, e.g. `B-ROLL_MASTER`).
2. **Stringout:** the sequence with every book shot on V1, LUT/Lumetri already applied (config `brollStringout`; Narnia: `B-Roll`, 8K 23.976). The project is config `brollMasterProject`.
3. **VFX root:** the folder that gets `BC_Plates/` and `BC_Psd/` (Narnia: `…/HOC_NAR01 (Narnia)/03_VFX`). It is config `vfxRoot` (env `BP_VFX`, loaded by
   every wrapper). Show it to the user and confirm it before writing anything there; never derive it from other paths.

**Tools** (`$BPP/scripts/pipeline/`): `br.sh '{proj:"…",seq:"…",out:"'$BP_S'/"}' <br_script.jsx> '<extra js>'` runs `br_common.jsx` + the script in Premiere
(`BR_JSON=file` saves the result as JSON). `br_plan.py <cmd>` runs in `$BP_S`. Start with
`export BP_S=<scratchpad>/broll; mkdir -p $BP_S`, and run the wrappers from the project folder (they read `book-plates.json` there; or `export BP_PROJECT=<project folder>`).

**R0. Dump.** `BR_JSON=$BP_S/br_dump.json br.sh '{…seq:"B-Roll"…}' br_dump.jsx`: V1/V2 clips in time order, frame rate, Lumetri per clip, and the nest
names already in the project (numbering continues from them, so a second shoot day carries on at BC_42 / LP_16). Report V1 clips without Lumetri
(Narnia had one: `A002_A001_1112LI`). If V2 already holds nests, stop and ask (the setup may have been run already).

**R1. Look at every shot.** `br_plan.py fr-classify` → `br.sh … br_frames.jsx "$(cat fr.js)"` exports JPEGs at 25/50/75% of each clip into `cls/`.
`br_plan.py samples` lists their brightness and flags **lightpan** candidates (max/min > 1.5). Tile with `GC=3 grid.py` and look at all of them.
For each lightpan, `br_plan.py fr-lp <i,j,…> 0.5` then `br_plan.py lum` → `br_lum.json`: the brightest pass (page-centre luminance ≥ 50% of peak,
contiguous around the peak) becomes the nest's trim, and the peak frame becomes the plate. Check: A121 in Narnia → LP_01 at 165–171.5 s.

**R2. Classify** into `br_class.json` (`{"<V1 index>": {"cls":…, "title":…, "nest":true, "note":…}}`):
| class | what it is | nest name | section | bin | plate → PSD |
|---|---|---|---|---|---|
| `cover_named` | a book cover with a readable title | `<Book> Book Cover` (repeats ` 02`, ` 03`) | Named Book Covers | Nests/Named Book Covers | `BC_Plates/Named Pages`, no PSD |
| `title_page` | a printed title page | `<Book> Title Page` (repeats ` 02`…) | Named Cover Pages | Nests/Named Title Pages | `BC_Plates/Named Pages`, no PSD |
| `cover_blank` | a blank cover | `Book Cover_N` | Blank Book Covers | Nests/BC Blank Covers | `BC_Plates/Book Covers`, no PSD |
| `page_h` / `page_v` | blank page(s), landscape / portrait in frame | `BC_NN` | Horizontal / Vertical Blank Pages | Nests/BC Blank Pages | `BC_Plates/B-Roll` → `BC_Psd/B-Roll` |
| `lp_h` / `lp_v` | blank page with the light sweeping across | `LP_NN` | … Blank Pages - Lightpan | Nests/BC Lightpans | `BC_Plates/Lightpan` → `BC_Psd/Lightpan` |
| `text_unsure` | a printed text page (no title) | `BC_NN` | Not Sure | Nests/BC Blank Pages | `BC_Plates/B-Roll`, no PSD |
| `unsure` | cover whose title can't be read, anything else unclear | no nest | Not Sure | — | — |
- **Page orientation** = how the page sits in the frame (wider than tall = horizontal). If you can't tell, guess; don't put a blank in Not Sure for that.
- **Unreadable cover title** → `unsure` (Not Sure, no nest). Don't invent a title. Titles you can read: use the book's real title as printed.
- **Lighting variants:** when back-to-back shots differ only in lighting, only the **rightmost** gets a nest and plate; give the others `"nest": false`
  with a note (they still go in their section of Organized).
- Numbers run left to right in stringout order, continuing from what the project already has (`BC_` zero-padded, `Book Cover_N` not).

**R3. Checkpoint (the only stop).** `br_plan.py plan` → `br_plan.json` + `br_plan.md`. Show the user the table, the section counts and the
contact sheets, plus anything you weren't sure about. **Wait for OK** (or corrections to `br_class.json`, then re-run `plan`). Everything after this runs straight through.

**R4. Nests.** `br.sh '{…seq:"B-Roll"…}' br_nests.jsx "\$.global.__NESTS=$(python3 -c "import json;print(json.dumps(json.load(open('br_plan.json'))['nests']))");"`.
Per shot it targets V1 only, sets the sequence in/out to the clip (or the lightpan trim), `createSubsequence(false)`, renames it, moves it into
its `Nests/…` bin, and overwrites it onto **V2** over the clip. It skips names that already exist or a V2 that's occupied.
Check every line says `nest video 1 audio 0 Lumetri | on V2 …`, and that the audio counts end the same as they started.
(The overwrite is done with the audio tracks locked: unlocked, the nest's silent audio **replaces the stringout's A2**. Locking makes Premiere
add an empty audio track per nest instead, which the script removes. If the stringout already had empty audio tracks it leaves them and warns.)

**R5. Plates and PSDs.** `br_plan.py fr-plates` → `br.sh … br_frames.jsx "$(cat fr.js)"` exports TIFFs (8K, with LUT) at the middle of each nest
(lightpans: the peak frame) into `BC_Plates/<B-Roll|Book Covers|Lightpan|Named Pages>/<nest>.tif`. Existing files are skipped, never overwritten.
**TIFF, not PNG** (PNG gets a Rec.709 tag and shifts colour). Wait a few seconds (exports are async), check that every TIFF exists, is 7680×4320
(`sips -g pixelWidth`) and isn't black. Then `br_plan.py psd`: `sips` TIFF → flat PSD for every `BC_NN` blank and `LP_NN` (never overwrites).

**R6. B-Roll - Organized.** `br.sh '{…seq:"B-Roll"…}' br_organize.jsx "\$.global.__ORG={name:'B-Roll - Organized',sections:$(python3 -c "import json;print(json.dumps(json.load(open('br_plan.json'))['sections']))")};"`.
It clones the stringout, removes the audio, and with QE moves every V1 clip together with its nest(s) into section order (stringout order within
a section), gapless. Then it adds a sequence marker spanning each section, in this order: Named Book Covers, Named Cover Pages, Blank Book Covers,
Horizontal Blank Pages, Vertical Blank Pages, Horizontal Blank Pages - Lightpan, Vertical Blank Pages - Lightpan, Not Sure. Empty sections are skipped.
It must end with `verified: QE order sorted, no gaps, nothing left in staging` and `end = expected`. The stringout itself is left as it was.

**R7. B-Roll - Selects L01.** `br.sh '{…seq:""…}' br_selects.jsx '$.global.__SELS={from:"B-Roll - Organized",name:"B-Roll - Selects L01",nestsOnly:true};'`:
a clone of Organized with the R3D clips removed and every nest moved down to **V1** (markers kept), so the Super Duper selects step can bump picks to V2.
**Each later lesson**: if `B-Roll - Selects <Lesson>` doesn't exist yet, clone the previous lesson's one
(`{from:"B-Roll - Selects L01",name:"B-Roll - Selects L02",nestsOnly:false}`); earlier picks stay on V2.

**R8. Report and record.** Report the counts per section, the nest list, plates and PSDs written, anything skipped (existing files or names), clips
without Lumetri, and that the project was **not saved**. Then tell the user the plate PSDs are ready for their page smart objects. Add a short
"<COURSE> B-Roll master" paragraph to `COURSE_LOG.md` (project, sequences, VFX root, nest counts, anything unusual).

Not covered yet: a second stringout (another shoot day) after Organized exists. Narnia's "B-Roll 2" went into Organized as single-clip nests
(no script can copy a clip with its LUT between sequences). Run R0–R5 on the new stringout, then ask how to fold it in.
