# Text Overlays — Processes

A running record of the workflows, steps, and decisions we set up for this project.
Newest entries go at the bottom of the Process Log. Each process should be written so it can be repeated without re-deriving it.

## Start here: new computer or new editor (2026-12-03)
Read this first. Everything below it is the detailed log.

**Fresh Mac checklist**
1. Get the kit: install the **lecture-kit** plugin from the team marketplace (`/plugins` → add `tgdistantmoon/claude-marketplace` → lecture-kit → Install), make an empty course folder, **open that folder in VS Code (File → Open Folder)** and type `/lecture-kit:setup`. Or copy this folder (e.g. from TARS `03_VFX/Text Overlays`) and say **"set up"**. Every session must have the kit folder open in VS Code, or Claude has none of the tools or rules. `setup/setup.sh` installs the runner panel for this folder, sets Adobe's PlayerDebugMode and checks permissions.
2. Grant **Accessibility** and **Screen Recording** to Visual Studio Code (System Settings → Privacy & Security), and click **Allow** when macOS asks to let VS Code control System Events / Premiere (**Automation**). Then quit and reopen VS Code.
   - If setup couldn't set PlayerDebugMode (the runner panel is missing from Window → Extensions), the editor pastes `for v in 9 10 11 12 13 14; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done` in Terminal and restarts Premiere.
3. Quit and reopen Premiere. Open the lecture project, then **Window → Extensions → "Claude Runner – <folder>"**. Dock it and leave it open.
4. Check: `runner/run_in_premiere.sh scripts/41_count_sequences.jsx`. It prints the open project, the active sequence and the text-nest count per lecture.
5. Install Adobe's **ExtendScript Debugger** in VS Code (Extensions → "ExtendScript Debugger" by Adobe, ID `Adobe.extendscript-debug`). It is the backup way to run a `.jsx` in Premiere when the runner panel is closed. Then install the Premiere MCP Bridge ("install the MCP Bridge" keyword in CLAUDE.md).
5a. **Templates in the edit** (each lecture): the sample overlay at the end of the edit, one hand-styled attribution line per book (copied with `runner/copy_layer.py`), one V4 still with its V5 paper + V6 adjustment pair (copied with `runner/stack_paste.py`), the rack-focus adjustment clip, and an example credits doc in `10_Credits/` if a format is required. A new look: the editor builds one by hand and Claude records how to copy it here.
6. A new copy has no run logs, renders or queue (`inspection/`, `runner/done/` are not copied). That's expected.

**Keywords** (see CLAUDE.md): "set up", "start the lecture", "find sources", "fix the markers", "measure the template", "tidy up".

**The lessons that matter most** (each is explained in the sections below)
- **Check the open project before every Premiere step.** Premiere can have several projects open, and scripts act on the active one (it bit us twice).
- **Never move keyframes by script.** The template's keys are custom-eased and ExtendScript can't read or recreate the curves. Change lengths by razoring in the quiet hold region (stack +310…+1146) and moving clip pieces instead.
- **Masks can't be read, copied or edited by script.** The cards and stack layers have animated opacity masks (wipes). Build overlays by copy/paste of the sample overlay + Replace With Clip, never by recreating them.
- **Hold pieces carry hidden animation just past their end.** Pieces made by Replace With Clip have the template's out keys and mask wipes shifted into their source. Never lengthen a hold piece past what it already showed. Razor and slip it to a clean stretch instead (`48_razor_slip.jsx`).
- **Replace With Clip resets the in point to 0** and shifts the keys with it. Don't slip afterwards unless you mean to.
- **Never `move()` clips long distances** past other clips. Premiere's internal order breaks and the region renders EMPTY. Paste in place.
- **The BG zoom lives on the BG clip pieces** (Transform, Uniform Scale ON, constant 25/1399 % per frame). After ANY length change, re-key with `14_bg_zoom.jsx` and check with `15` (must be 0.0000).
- **Text can only be set by pasting into the Program Monitor** (native text graphics aren't scriptable). Hands off the keyboard and mouse during paste and menu runs. The Program Monitor must be visible on the main display.
- **Attribution title can't be retyped by keystrokes.** The editor fixes one nest per book by hand; `copy_layer.py` copies it to the rest.
- **Verify by rendering real frames** (`18_export_nest_frames.jsx`). Clip data alone missed several bugs. Compare frames numerically: contact sheets drawn with AppKit look darker than the real frames.
- **Quote wording:** check every quote against the edition he actually reads (`quotes/sources.py match`, rated ✅/🔶/⚠). A different translation of the right book is NOT good enough. Never use pirated copies: get in-copyright editions legally or mark the cards ⚠.
- **Never delete project items, never touch the sample overlay, and ask before re-pasting a card the editor styled by hand.**
- **zsh gotcha:** `$var` isn't word-split. Loop over pairs with `for a b in …` or use `${=var}`.

## Project Overview

- **Location:** `~/Documents/Claude Projects/Text Overlays`
- **Started:** 2026-12-01
- **Purpose:** Automate building text-overlay stacks in Premiere Pro for every place a professor quotes something in a lecture timeline.

## Overlay Stack Rules

- **Stack makeup:** a bottom adjustment layer, a background plate nest, and text nest(s) on the tracks above it.
- **Keyframes live on effects applied to the nest clips in the main timeline**, not inside the nests.
- **In and out transitions are fixed.** The in keyframes sit at the same offset from the overlay's start, and the out keyframes at the same offset from its end, on every layer and every effect. Only the hold in the middle changes length to fit the quote.
- **Bottom adjustment layer:** its start and end follow the V1 video clips, but its keyframes line up with the keyframes on the other layers, wherever its own in and out points fall.
- **Naming:** `<Type> - L<lecture#> <overlay##>`. The lecture number comes first, then a 2-digit overlay number.
  - Text nests: `Text - L2 02`
  - Background nests: `Background Plate - L2 02` (confirmed 2026-12-01)
- **Border nest is shared.** Every stack uses the same `Border` nest; it is never duplicated.
- **Source text:** Montesquieu, *Considerations on the Causes of the Greatness of the Romans and Their Decline*. The professor reads quotes aloud from this one text.
- **Timing rule (user, 2026-12-01):**
  - The in transition is finished by the time he starts reading the quote, i.e. the text is fully sharp on his first word.
  - The out transition starts as soon as he finishes the quote.
  - The user fine-tunes creatively afterwards.
- **Template anchors (frames):**
  - The text is sharp (V9/V10 Gaussian Blur hits 0) **176 f after the text clip starts**, which is stack frame 235.
  - The earliest out keyframe is stack frame 1169, **934 f after sharp**.
  - No keyframes fall between stack frames 305 and 1146; that's the "safe hold" region.
- **Keyframes are custom-eased** (bezier). Measured 9–34% off linear (`10_probe_easing.jsx`). A script can't read or recreate the curves, so **never move keyframes by script**. Change the hold length by cutting the clips in the safe hold region and moving the clip halves instead.
- **Duplicated nests** each get a new name and are filed in their own bin (Text Layers bin, Backgrounds bin), so editing one overlay never changes another.

## Tools & Setup

- **Premiere Pro 2025 or newer** (built and tested on 2026).
- **VS Code + Claude Code.** Optional: **Adobe ExtendScript Debugger** (extension ID `Adobe.extendscript-debug`) runs the `.jsx` scripts against Premiere.
  - Install: VS Code → Extensions panel → search "ExtendScript Debugger" → Install.
  - Run a script: open the `.jsx` → Run and Debug, or the ExtendScript target picker in the status bar → choose **Adobe Premiere Pro 2026** → run.
- **Scripts** live in `scripts/` and are numbered in the order they're used. Output goes to `inspection/`.
- **Claude Runner panel** lets Claude run scripts in Premiere without VS Code.
  - Source template: `runner-panel/`. **Installed per project by `setup/setup.sh`** as `~/Library/Application Support/Adobe/CEP/extensions/claude-runner-<slug>/`. It shows as Window → Extensions → "Claude Runner – <folder>".
  - Requires Adobe's PlayerDebugMode for CSXS 9–14 (setup.sh sets it).
  - Open it once per session and leave it open.
  - Claude runs a script with `runner/run_in_premiere.sh scripts/<name>.jsx [timeout] '<ARGS JSON>'`. The panel picks up jobs from the LOCAL queue `~/Library/Application Support/ClaudeTextOverlays/<slug>/runner/queue/` (see `runner/env.sh`) and writes results to `done/`. A heartbeat file updates every second while the panel is alive.
  - After editing `runner-panel/`, run `setup/setup.sh` again and reopen the panel.
  - To remove it, delete the installed folder.
  - (History: the first panel, "Claude Script Runner", watched `<project>/runner/` directly on the original Mac.)

## Portable toolkit (2026-12-02): how it works on any Mac / lecture
- **Keywords** are in CLAUDE.md: "set up", "start the lecture", "measure the template", "tidy up". The editor guide is README.md.
- **`setup/setup.sh` ("set up")** installs a runner panel built for THIS project, from the template in `runner-panel/` (`__ROOT__`, `__NAME__` and `__BUNDLE__` are filled in).
  - Panel: `~/Library/Application Support/Adobe/CEP/extensions/claude-runner-<slug>`. Window menu name: "Claude Runner – <folder>".
  - Its queue is LOCAL to the Mac: `~/Library/Application Support/ClaudeTextOverlays/<slug>/runner`. So editors sharing a project on the NAS never pick up each other's jobs. `<slug>` = folder name + hash of the project path (`runner/env.sh`).
  - Also sets PlayerDebugMode for CSXS 9–14 and writes `machine.json` (Premiere app/process name).
  - It checks Accessibility (an osascript test) and Screen Recording (a screencapture test) and lists what's left to do by hand.
- **`setup/new_lecture.py` ("start the lecture")** asks Premiere (`40_detect_project.jsx`) for the sequence, fps, frame size, end of edit and the **sample overlay = the last group of clips above V1** (each track's last clip, starting within 400 f of each other). From that it finds the template frame and the layer roles. It finds the transcript in `transcripts/` and the books in `books/`, then writes **`config/lecture.json`**.
- **Every script reads `config/lecture.json` via `quotes/lecture.py`** (LECTURE, PFX = "L<n>", SEQ, FPS, TEMPLATE_FRAME, TRANSCRIPT, BOOKS, PROFILE) or `_cfg` in `make_overlay.sh`. Lecture files are named `quotes/L<n>_*`.
  - `L<n>_quote_list.json`: the quotes Claude found.
  - `L<n>_screen_text.md`: the book wording.
  - `L<n>_specials.json`: long overlays and split nests, as data.
  - `L<n>_cuts.json` and `L<n>_hold_extra.json`.
- **Template profile `templates/hoc_short_course.json`** holds every measured fact about the look: tracks, stack anchors, quiet zone, BG zoom, card layers with their mask timings, center rule, line pitch, tall-card rule, line-break model and limits, reading time, and the user's reference cards. The python planners read it. **Still hard-coded in the JSX scripts** (11, 14, 34, 35): change them via ARGS or re-measure if a new template differs.
- **Specials are generic now.** `plan_cards2.py` handles `split_nest` (text after the hold cut comes from "<nest>b") and `long` (segment list: timeline range → text nest + nest frame). Verified: the regenerated L2 plan has identical timing and layers to the hand-built one. `finish_and_check.py` derives the hand-off checks from the same file and compares text-only nest renders.
- **Program Monitor position is found automatically:** `quotes/find_monitor.py` finds the pure-black video area of an open text nest in a screenshot of the main display. Tested and in use in `paste_all.py` since L3 (2026-12-02).
- **Always confirm the right project is open before touching Premiere** (`41_count_sequences.jsx`). On 2026-12-02 the user had switched to another project mid-session; the scripts failed safely on the missing nests.
- **On THIS Mac (transition):** the old "Claude Script Runner" panel still watches `<project>/runner`. A symlink `~/Library/Application Support/ClaudeTextOverlays/TextOverlays-f5bc2e/runner → <project>/runner` bridges it. Running `setup/setup.sh` here installs the new per-project panel. Then remove the old one by deleting `~/Library/Application Support/Adobe/CEP/extensions/claude-script-runner`.

## Shared copy for other editors
- **Location:** `smb://172.27.100.251/TARS/00_Projects/Hillsdale/Online Courses/HOC_MON01 (Montisque)/03_VFX/Text Overlays`, mounted on this Mac at `/Volumes/TARS/…/03_VFX/Text Overlays`.
- **First copied 2026-12-02** with rsync, excluding `inspection/` (renders and desktop screenshots, ~760 MB) and the runner's queue/done logs. Verified by checksum: 72 files identical.
- **To update it:** `rsync -a --exclude 'inspection/' --exclude 'runner/done/' --exclude 'runner/queue/' --exclude 'runner/running/' --exclude 'runner/heartbeat.txt' --exclude '.DS_Store' ./ "/Volumes/TARS/00_Projects/Hillsdale/Online Courses/HOC_MON01 (Montisque)/03_VFX/Text Overlays/"`
- **Portability status (updated 2026-12-03):**
  - ✅ Runner panel: `setup/setup.sh` installs one per project, with a local queue. Nothing is tied to one user's home folder.
  - ✅ Paste-click geometry: the Program Monitor is found automatically (`find_monitor.py`).
  - ✅ Lecture specifics: sequence, template frame, lecture number and transcript are in `config/lecture.json` (from `setup/new_lecture.py`). Long/split overlays are data in `quotes/L<n>_specials.json` and `L<n>_cuts.json`.
  - ✅ Per-machine setup: `setup/setup.sh` (PlayerDebugMode, panel, permission checks).
  - ✅ Code: Python 3 standard library only (the macOS python3 from Xcode Command Line Tools is enough), plus zsh, osascript/JXA, sips, screencapture, textutil and curl. No pip installs.
  - ⚠ Still template-bound: card mask timings, line-break pixel model and font widths are measured from the HOC short-course template (`templates/hoc_short_course.json`, plus constants in JSX 11/14/34/35). A different template → "measure the template".
  - ⚠ Scripts act on whichever project is ACTIVE in Premiere: always check with `41_count_sequences.jsx` first.

## Fresh kit for a new course or editor (2026-12-07)
**Purpose:** A clean copy of everything we've built (no lecture data) that a new editor can drop on the server next to a new course and start with "set up".
**Inputs:** This project folder.
**Steps:**
1. Copy without lecture data: `rsync -a --exclude 'inspection/' --exclude 'runner/done/' --exclude 'runner/queue/' --exclude 'runner/running/' --exclude 'runner/heartbeat.txt' --exclude 'Books/' --exclude 'transcripts/' --exclude 'config/*.json' --exclude 'quotes/L*' --exclude 'tools/art/*.json' --exclude '__pycache__' --exclude '.DS_Store' ./ "$HOME/Desktop/Claude Lecture Kit/"`
2. Recreate the empty folders: `Books/`, `transcripts/`, `inspection/frames/`, `runner/queue|running|done/`, `GETTING STARTED/` (Finder tag: Green). Add `Books/README.md` and `transcripts/README.md` (how to add files).
3. Remove course-specific defaults from code: `tools/art/dl.py` needs `ART_DEST`; `sheet.py` reads `ART_PICKS`; `quotes/lecture.py` defaults are ""; `runner/blur_paste.py` and `stack_paste.py` read `SEQ` from the env or `config/lecture.json`.
4. Rewrite `CLAUDE.md` for the kit: all keywords, the ground rules, and the editors' memory notes as "House rules" (memory doesn't travel; CLAUDE.md does).
5. `README.md`: capabilities table, per-lecture steps, folders.
6. Editor guide: write `GETTING STARTED/guide.html`, then render it: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="GETTING STARTED/Getting Started with Claude.pdf" "file://<abs path>/GETTING STARTED/guide.html"`. Check it with `qlmanage -t -s 1100 -o <dir> <pdf>`.
**Output:** `~/Desktop/Claude Lecture Kit/` (about 136 files, under 1.1 MB). The editor moves it to the server, one copy per course.
**Notes:** No pandoc or reportlab on this Mac: Chrome headless is the PDF route (ignore its CVDisplayLink error line). When the house rules change, update both this project's CLAUDE.md and the kit's. Runner state lives per machine in `~/Library/Application Support/ClaudeTextOverlays/<slug>/`, so the folder copies cleanly.

## Process Log

### Template

```
### <Process name> — YYYY-MM-DD
**Purpose:** What this process accomplishes.
**Inputs:** Files, assets, or settings it needs.
**Steps:**
1. ...
2. ...
**Output:** What it produces and where it's saved.
**Notes:** Gotchas, settings that matter, things to change next time.
```

### Project setup — 2026-12-01
**Purpose:** Start a log of every process we create for this project.
**Steps:**
1. Created `PROCESSES.md` (this file) in the project root.
2. Created `CLAUDE.md` telling Claude to update this file whenever a new process is created or changed.
**Output:** `PROCESSES.md`, `CLAUDE.md`

### Inspect the timeline (read-only) — 2026-12-01
**Purpose:** Capture how the existing overlay stack is built (tracks, clips, nests, effects, keyframe times, bins) so the build script can copy it exactly.
**Inputs:** The lecture sequence open and active in Premiere Pro.
**Steps:**
1. In Premiere, click into the lecture timeline so it is the active sequence.
2. Claude runs `runner/run_in_premiere.sh scripts/01_inspect_timeline.jsx`. Without the runner, run the script from VS Code against Premiere Pro 2026.
**Output:** `inspection/timeline_dump.json`. Nothing in the project changes.
**Notes:** Effects and keyframes are recorded for every video track except V1, which holds the lecture footage, to keep the file small.

### ✅ Build all overlays for a lecture (CURRENT METHOD) — 2026-12-01
**Purpose:** Build every overlay from the quote sheet, timed to the quotes, hands-off.
**Inputs:**
- `quotes/L<#>_quotes.csv` from `build_quote_sheet.py`.
- The template stack (sample overlay) parked after the lecture. Its frame is found by `setup/new_lecture.py` and stored as `template_frame` in `config/lecture.json` (L2: 55370 at build time, L3: 68462).
- The runner panel is open; VS Code has Accessibility permission.
**Command:** `runner/build_all.sh quotes/L<n>_quotes.csv [from#] [to#]`. It runs `make_overlay.sh <#> <stackStart> <holdChange>` for each row. Already-built rows and rows with `approved` = no/skip are skipped. It logs to `inspection/build_all.log` and stops at the first failure.
**Per overlay (`make_overlay.sh`), ~30–40 s, hands off the keyboard and mouse:**
1. `02` creates or reuses the `Text - L# ##` and `Background Plate - L# ##` nests, cloned from the template's nests.
2. `07` selects the template stack and sets the playhead to the stack start.
3. Menus: Edit → Copy, Edit → Paste.
4. For V7, V9 and V10: `09` finds the pasted clip, `08` selects it plus its new nest, then menu Clip → Replace With Clip → From Bin.
5. `11_retime_hold.jsx` changes the hold length:
   - **Grow:** razor at stack +700, move the right pieces later, extend the left pieces.
   - **Shrink:** razor at stack +310 and +310+|Δ|, delete the middle, move the right pieces earlier.

   No keyframe is ever edited, so the custom easing stays exact.
5b. `14_bg_zoom.jsx` moves the **background zoom** out of the overlay's own BG nest and onto the BG clip pieces in the timeline (user decision 2026-12-01: zoom speed stays the same on every overlay).
   - The nest's V10 adjustment-layer Transform, Scale 125→100 linear over 1399 f, is made static at 100.
   - Each BG piece gets a Transform at the top of its effects, keyed so the zoom is continuous across the cut at the template's speed, holding at 100 after 1399 f.
   - `15_sample_bg_zoom.jsx` samples it and must report 0.0000 deviation.
   - The template's own nest keeps its original zoom; only the per-overlay copies change.
   - **Uniform Scale must be ON** on the clip Transform. When `14` runs on a reused nest (zoom already moved), it adds a fresh Transform that defaults to Uniform Scale OFF. Then only the height zooms and the plate **warps**. This hit 19 pieces on L2 04/18/19/21/24/27 and was fixed with `38_fix_uniform_scale.jsx` (2026-12-02). `14` now always sets Uniform Scale on. Check with `37_probe_bg_transform.jsx`.
   - **Constant speed for the whole time on screen (user, 2026-12-02).** The rate is 25/1399 % per frame (the template's), with no hold. Overlays up to 1399 f start at 125%. Longer ones start higher so they end exactly at 100% and never shrink the plate: L2 19 126.0%, L2 24 125.0%, L2 27 125.7%, L2 21 155.7%. Implemented in `14_bg_zoom.jsx` (START = max(125, 100 + rate × BG length)) and checked by `15`.
6. `03_verify_overlay.jsx` checks each layer's nest and every keyframe against the template. In keys are measured from the stack start, out keys from the stack end, labelled by order.

**What animates inside the nests (inspected 2026-12-01 with `13_inspect_nest.jsx`):**
- **Border:** static, so cuts are invisible. Its V1 image ends at nest frame 1637; the other layers run to 2805.
- **Background Plate:** the zoom described above. Plate layers V1–V10 end at nest frame 1829; unrelated images sit after 2040.
- **Text:** has its own linear fades between text cards. **Rule (user):** in multi-quote overlays the card-to-card fades happen when he moves to the next quote, and a fade must never straddle a hold cut. In the text phase, lay out each overlay's text nest from the sheet's quote times, accounting for the cut mapping. Timeline τ after the cut maps to nest τ + |Δ| for a shrink, or τ − Δ for a grow.
**Nest-length limit for big grows:** growing extends the left pieces further into each nest. L2 21 (+1817 f) would run past the plate (1829) and the border image (1637). It needs special handling (see open questions). All other grows stay within the nests.

**Merging rule (user, 2026-12-01):** when quotes are close enough that their overlays would overlap, use ONE overlay from the first quote's in to the last quote's out. It holds through his commentary instead of cutting back to the professor.
**Include all quotes** (user, 2026-12-01). The user deletes any they don't want.
**Remove an overlay:** `run_in_premiere.sh scripts/06_remove_stack.jsx 60 '{from:<startFrame>,to:<endFrame>}'`
**Status L2 (2026-12-01):**
- 37 quotes → 29 overlays.
- **28 built and verified:** L2 01–20 and 22–29. Every overlay's hold change matches the sheet, every eased keyframe matches the template, and the BG zoom deviation is 0.0000.
- Audio is untouched (2 tracks), no overlaps on V6–V10, and 28 Text + 28 BG nests are filed in their bins.
- **L2 06** (3 s quote) needed −863 f but the safe max is −855 f. It was built at −855, so the out transition starts 8 f after the quote ends. That cut also removed the template's 2nd Fast Blur key, which is harmless because Fast Blur is 0 at both keys.
- **Max grow is 446 f with one cut.** The left pieces may not extend past stack +1146, where the template's out keyframes begin; beyond that the out animation plays mid-hold. `11_retime_hold.jsx` now refuses larger grows. A build of L2 21 (+1817) failed verification for exactly this reason and was removed (2026-12-01).
- **Text rule (user, 2026-12-01):** on-screen quotes use the **book's exact wording**, even where he changes a word. Leave out his quips, whether mid-quote or at the end.
- **L2 21 built and verified (2026-12-01) as ONE overlay** (3195 f, +1817), using the long-overlay method below. Keys match, zoom deviation is 0.0000, internal clip order is clean, and rendered frames across the hold show the full overlay.

### Long overlays: grows beyond 446 f (method used for L2 21) — 2026-12-01
1. Run `make_overlay.sh <#> <start> 0` to build at template length.
2. Run `22_cut_and_open.jsx` to cut the quiet middle into reusable sections, e.g. **P** = stack +310…+810 (500 f) and **Q** = +810…+1127 (317 f), cut at +1140, and open a gap the size of the first section.
3. **Repeat for each section:**
   - `20_select_at.jsx` selects the section and puts the playhead in the gap (`need` = section length).
   - Menus: Edit → Copy, then Paste. The paste lands natively in place.
   - `22_cut_and_open.jsx` opens the next gap.

   Choose section lengths so the seams avoid the text cross-fades.
4. Text copies get their own text nests (`Text - L# ##b/c/d…`, made with `19_clone_nest.jsx`), swapped on with Replace With Clip. Copies showing the same static card can share a nest.
5. Run `14_bg_zoom.jsx` to re-key across all pieces, then `15`, then `03`. Check order with `25_qe_items.jsx` and render frames with `18_export_nest_frames.jsx`.
**Hard-won rules:**
- **Never `move()` clips long distances** past other clips, e.g. from a scratch area. Premiere's internal item list goes out of order and the engine renders the region as EMPTY, even though the DOM and keyframe checks look fine. Paste in place and only move within empty space. Check with `25_qe_items.jsx`.
- **Replace With Clip resets the in point to 0 AND shifts the clip's keyframes with it.** Don't slip afterwards; leave the in point at 0. Pieces from the quiet middle then show no keys.
- **Premiere's clip list isn't in time order after pastes.** Scripts must follow pieces by timeline position (03, 14 and 15 are fixed).
- **Render real frames to confirm.** The keyframe checks alone missed the empty-region bug.
**L2 21 text-nest map (for the text phase):**

| Timeline | Nest | Content |
|---|---|---|
| 32212–33293 | `Text - L2 21`, nest 0–1081 | cards #23 → #24 |
| 33293–33793 | `21b`, nest 0–500 | #24 → #25 fade, which should end at 33519 |
| 33793–34293 | `21c`, nest 0–500 | #25 |
| 34293–34793 | `21c`, nest 0–500 | #25 |
| 34793–35110 | `21d`, nest 0–317 | #25 → #26 fade, which should end at 34956 |
| 35110–35348 | `Text - L2 21`, nest 1081+ | #26 | It needs the user's choice: extend the images inside the BG copy and the shared Border nest, or split the overlay in two.
**Bug fixed during the run:** a failed retime was swallowed by a pipe and L2 06 was left at full length. `make_overlay.sh` now stops on a retime failure and verifies the hold change equals the requested Δ.

### Add a new overlay stack, hands-off (superseded by the section above, kept for history) — 2026-12-01
**Purpose:** Build a new overlay stack that is an exact duplicate of the template stack: masks, easing, Lumetri and every keyframe. It gets its own Text and Background Plate nests. No manual steps.
**Inputs:**
- Lecture timeline open in Premiere; the template (first) stack is on V6–V10.
- The runner panel is open.
- VS Code has Accessibility permission.
**Command:** `runner/make_overlay.sh <overlay#> <targetFrame> [lecture#]`, e.g. `runner/make_overlay.sh 3 5200`. Set `SEQ_NAME=...` if the lecture sequence name differs.
**What it does:**
1. `02_prep_new_overlay.jsx` with `nestsOnly:true` duplicates the Text and BG nests as `Text - L# ##` and `Background Plate - L# ##`, and files them in `TEXT OVERLAYS/TEXT` and `TEXT OVERLAYS/BG`.
2. `07_select_for_copy.jsx` selects the template stack, puts the playhead on the target frame and targets V6 only. It stops if the target space isn't empty.
3. Menus: Window → Timelines → (sequence) to focus the timeline, then Edit → Copy and Edit → Paste.
4. For each of V7 (→ BG nest), V9 and V10 (→ Text nest):
   - `09_pasted_start.jsx` finds the pasted clip.
   - `08_select_for_replace.jsx` selects that clip plus the new nest in the Project panel.
   - Menus: focus the timeline, then Clip → Replace With Clip → From Bin.
5. `03_verify_overlay.jsx` checks that each layer uses the new nest and every keyframe offset matches the template.

**Don't touch the keyboard or mouse while it runs** (about 20 s).
**Verified:** overlay L2 02 at frame 1858. Every layer and every keyframe offset matches the template.
**Gotchas:**
- **Premiere ignores direct AppleScript clicks on nested menu items.** `runner/menu.sh` opens each menu level in turn.
- **The runner panel can crash** ("NSDistantObject invalid" in `~/Library/Logs/CSXS/`). Reopen it with `runner/menu.sh Window Extensions "Claude Script Runner"`. Opening it straight from the menu works now that Accessibility is granted.
- **Cloning a nest opens it as a timeline tab.** Always focus the lecture timeline by name before menu commands.
- **`03_verify_overlay.jsx` compares the LAST clip on each track** against the template. Update it before building overlays out of time order.

### Find quotes and build the quote sheet — 2026-12-01
**Purpose:** Turn a lecture transcript into a reviewed list of quotes with frame-accurate overlay placement.
**Inputs:** A transcript export from Premiere's Text panel for the **rough-cut sequence**, so its times match the timeline. Format: `HH:MM:SS:FF - HH:MM:SS:FF` / speaker / text.
**Steps:**
1. Save the transcript to `transcripts/<sequence name>.txt`.
2. Claude reads it and identifies the quotes he reads from Montesquieu, as opposed to his commentary. Each quote goes into the `QUOTES` list in `quotes/build_quote_sheet.py` as a start phrase, end phrase, confidence and note, using the phrases exactly as transcribed.
3. Run `python3 quotes/build_quote_sheet.py`. It writes `quotes/L<#>_quotes.csv` with:
   - quote in/out (timecode and frame)
   - duration
   - stack start/end frames
   - hold change
   - confidence
   - notes and flags (too short / overlaps previous overlay)
4. The user reviews the sheet: approves or deletes rows, adjusts times, adds missed quotes.
**Notes:**
- **Timecode is 23.976 NDF:** frame number = total timecode frames at 24 per second.
- **Times inside a segment are estimated** by character position, about ±0.5 s; fine-tune afterwards.
- **Placement:** `stack_start = quote_in − 235`. Hold change = (quote_out − quote_in) − 934 frames.
- **Short quotes:** a quote shorter than 70 frames (~2.9 s) can't shrink the hold enough without cutting into keyframes.
- **Close quotes overlap:** each stack has about 9.8 s of lead-in and 8.7 s of tail, so quotes closer together than that overlap. Merge them into one overlay or decide per case.

### Fresh overlay plan from the transcript + book (L1, 2026-12-07)
**Purpose:** Plan every quote overlay of a lecture from scratch: which quotes, how they group into overlays, card text and line breaks, and times. No Premiere.
**Steps:**
1. `python3 quotes/scan_reading.py <transcript> Books/text/<book>.txt [...]` lists every stretch he reads word for word (4-word matches, gaps of up to 3 words joined; spans of 8+ words). It catches quotes nobody carded (L1: the Campus Martius quote, Caleb's note 100).
2. Card text, one quote per row, in `quotes/L<n>_fresh_cards.tsv` (`id<TAB>text`). It must be book-exact; reuse approved screen text where it exists (`L<n>_screen_text.tsv`) and add new quotes from the book.
3. `python3 quotes/plan_fresh.py quotes/L<n>_fresh_cards.tsv <transcript> quotes/L<n>_fresh --merge 600` writes `_plan.json` and `_proofread.md`:
   - times each card from 3-word matches (an aside of up to 30 words mid-quote is bridged)
   - lays out lines with the house taper (top line widest, ≤ 2,300 est. px, ≤ 6 lines; windowed search: the full `taper()` takes minutes on 40-word cards)
   - ⚠ **Revised 2026-12-08 (F13, F15):** aim for 4 lines; middle lines may run to about 2,600 est px, and lines may cross a sentence break. The taper is a preference, not a rule. Break lines where the passage reads naturally, aiming for about 4 lines. Never stack a card into 5–6 short lines just to make it taper (L1 F13 card 2 came out as 6 lines). Use `taper()` only for candidates, then choose by reading sense and put the choice in `L<n>_fresh_breaks.json`.
   - a card that can't taper in 6 lines is split in two at punctuation nearest the middle (sentence first); split parts may near-taper
   - groups cards into one overlay when the gap is under `--merge` frames (L1: 600 f = 25 s; the gaps fell into ≤ 22 s and ≥ 26 s), at most 3 cards per overlay (the sample nest's V4/V5/V6)
   - hand line breaks go in `quotes/L<n>_fresh_breaks.json` {card id: [lines]} (checked to join back to the exact text)
4. The editor proofreads `_proofread.md` before anything is built.
**L1 result:** 46 cards in 24 overlays (was 34 cards in 27 hand-built overlays). Hand breaks: 29a, 30b (no layout met every rule).

### Build every overlay from the fresh plan, unattended (L1, 2026-12-07)
**Purpose:** Turn `_plan.json` into overlays in the lecture sequence overnight, one at a time, from the sample overlay.
**Before:** back up the sequence (L1: ROUGH-CUT_1.2; 1.1 untouched). Premiere open on the lecture with the runner panel, Program Monitor visible on the main display, no screen lock. Say hands off.
**Steps:**
1. `python3 runner/build_fresh.py spec quotes/L<n>_fresh_plan.json quotes/L<n>_fresh_spec.json`. Needs Premiere (renders dialogue A1 only; no menus). For each overlay:
   - in_start = first card's first word − 224; out_end = last card's last word + 107. Longer than the sample (1,708 f): the out starts early (L1 F05: 21 f).
   - plate: the least-used plate, never one of the last 3 overlays' (Caleb 077/110: same or over-used backgrounds); ties go to the old plate at that spot.
   - card change E (next card fully on): the longest pause (< −40 dB, ≥ 5 f) between the two cards, E = pause start + 65. Never before his last word + 159 (the fade-out can't start before he finishes). At most 20 f after the next card's first word. Halves read straight through (gap < 2 s): E = join + 100. E at most out_end − 175, or the shrink doesn't fit (L1 F06, F20).
   - It then runs `rebuild_overlay.py --dry` on every overlay (length + card-layout guards) and logs any that fail.
2. `python3 runner/build_fresh.py clear quotes/L<n>_fresh_spec.json`: a dry run listing old overlay clips (V11–V14 plus V10 "text scaling" only, 4000–56000 on L1). Check the list, then rerun with `--do`. ZOOM clips, L1 01/02 and the sample are outside the filter.
3. `python3 runner/build_fresh.py build quotes/L<n>_fresh_spec.json [first last]` runs `rebuild_overlay.py` for each, in timeline order, under `caffeinate`. It stops at the first failure. Rerunning skips overlays already placed (V13 first Scale key = in_start).
4. **Plate zoom continuity (required after every build):** the L1 plate nests zoom inside themselves (adjustment layer Transform 125 → 100 over 1399 f; L1 11 over 2250 f). The shrink cuts the middle out of the plate, so the second plate piece jumps ahead in that zoom = a background pop (L1: up to 18 %, found 2026-12-08). The nests are shared with the sample, so don't use `14` (it edits the nest). Run `scripts/78_bg_continue.jsx '{"seq":"<lecture seq>","from":<first overlay>,"to":<last>,"bgTrack":10,"dryRun":true}'` (39 first), then without dryRun. It adds a Transform to each later plate piece, keyed every 12 f, so the zoom continues as if never cut. Verify: render cut−1 and cut on every seam. Mean difference should be ~0.3 (normal zoom drift), with best-fit scale 1.0.
**Log:** `inspection/build_fresh.log`.
**Image pass done (L1, 2026-12-07):** report in `inspection/L1_overnight_report.md`. Steps used:
1. Dump V1/V2/V4/V13 around each note (`50_overlay_sources.jsx`); notes now inside a merged overlay need nothing.
2. Find his pauses at each spot (`build_fresh.pauses`), and cut images on pause ends.
3. `helpers/nestops.jsx` on the lecture sequence: razor V1 at the image edges and disable it under each new still (Caleb 053). Re-enable camera where an image now starts later. Razor V4–V7 where an editor still is retimed, and remove the trimmed pieces with `73_remove_range.jsx`.
4. `63_place_stills.jsx` (dry run first; label 7, blend 18). Extend an adjoining V5/V6 run with nestops `end`, or paste a pair with `SEQ=… SRC_LEN=106 runner/stack_paste.py 54676 "L01 Archival (Claude)" <starts>`.
5. Render one frame per still and compare with an editor still.
6. Awkward-cut scan: render A1 for the whole lecture. Flag shown camera→camera cuts with no frame below −40 dB within ±4 f (L1: one, 27:21:07).
**Earlier plan:** Caleb's image notes are in `tools/art/L1_image_notes.json`: 19 notes, timecode → 1.2 frame, kind cut / add / replace / cover / check. For each, check V4 at that frame first (the editor may have done it already), then follow "Pull public-domain art" + the image rules. Overnight: Wikimedia only; Artvee picks are listed for the editor. Rack-focus parts of a note are the editor's.
**Gotchas:**
- A card shown longer than its static hold (V5: 249 f) is razored into pieces of ≤ 244 f, each slipped to start inside the hold (static frames look identical); text is pasted into every piece. Before this fix, slipping one piece back replayed the fade-in and the paste check failed ("card not visible").
- Re-find the sample's V13 start before each run: editor trims move it (L1: 61825 → 61822 on 2026-12-07; 07 then reports "No template clip on V13").
- A nest built with a wrong layout is never deleted: rebuild into a new nest name (L1: "Text - L1 F01 v2").
- The project is saved after every overlay (`scripts/77_save_project.jsx`, `runner/save_watch.sh <build pid>` runs detached alongside the build).
- 18_export_nest_frames writes `….png.png` file names.
- Scans of book plates (e.g. Cichorius' Trajan's Column plates) have page background at ragged edges. Render a frame, then raise Scale and set Position y until no page shows (L1 Caleb 099: plate XI at 282 %, y 0.422). Flag anything over ~2× for Topaz.
- `rebuild_overlay.py` can't grow the sample stack, only shrink it. Card 1 must hold at least ~160 f past the razor or it pops (guard). Text comes from the plan (proofread), not the old cards.

### Find each quote's source and check the wording (✅ / 🔶 / ⚠) — 2026-12-02
**Purpose:** For every quote, find the passage it comes from in any text we have (local PDFs or public-domain texts from the web) and say how far the book's wording can be trusted for the screen. A lecture can use any number of books, people or documents.
**Inputs:**
- `quotes/L<n>_quote_list.json` (from "Find quotes")
- The transcript
- Every `Books/text/*.txt`
**No Premiere involved:** file and web work only, so it's safe while the editor works in Premiere.
**Steps:**
1. **Spot reading and citing in the transcript:**
   - Run `python3 quotes/sources.py cues`. It lists segments with cues such as "he writes", "quote", "says", "chapter", "book on…", "first/second/third".
   - Use the list to find the quotes and to name every source (author + work, or speech/letter/document).
2. **Local books:** extract each PDF in `Books/` with `quotes/extract_book.sh "Books/<file>.pdf"`. It writes `Books/text/<name>.txt` with page markers.
3. **Public-domain texts from the web:**
   - Run `python3 quotes/sources.py fetch <id> <url> --title "…" --edition "…"`. It downloads into `Books/web/<id>/` (HTML is converted with macOS `textutil`, PDFs with extract_book.sh), writes `Books/text/<id>.txt`, and records it in `Books/text/sources_index.json`.
   - Good sources: Avalon Project (Yale), Founders Online, Wikisource, Online Library of Liberty, Internet Archive (public-domain items), Project Gutenberg.
   - **Never pirated copies.** For a book still under copyright, the editor gets it legally (library, purchase, the professor's copy). Google Books or publisher previews can confirm single passages.
4. **Run the matcher:** `python3 quotes/sources.py match`.
   - `--only 6-12` checks some quotes only.
   - `LECTURE_CONFIG=config/lecture_L2.json python3 quotes/sources.py match` runs it for another lecture without touching `config/lecture.json`.
   - It writes `quotes/L<n>_source_matches.md` (he says / book passage / page / rating per quote) and a `.json` copy.
5. **Use the ratings for the screen text:**
   - **✅ exact:** he reads this very text. Use the book's words from the passage shown.
   - **🔶 close:** the passage is found but worded differently. Either it's another translation/edition (all of L3's Spirit of Laws against our Nugent PDF), or he paraphrased or skipped a sentence (L2 #12, #32). Check the wording. If it's the wrong translation, mark the screen text ⚠ and find the edition he reads.
   - **⚠ unverified:** no convincing passage (the page shown is only a guess). Screen text comes from his reading; mark it ⚠ in `L<n>_screen_text.md`.
**Output:** `quotes/L<n>_source_matches.md` / `.json`, and `Books/text/<id>.txt` for each source.
**Notes:**
- **How it rates:**
  - Matching is word by word, so punctuation, line breaks and hyphenation in the PDF don't matter.
  - Candidate passages are found from his rarer words, so a different translation is still located.
  - *runs* = share of shared words that sit in unbroken runs of 4+ words. A high value means the same edition. A different translation shares only short phrases.
  - ✅ needs book ≥ 0.75 and runs ≥ 0.75.
  - ⚠ means the book score is below 0.2, or no 3-word run in common.
- **Tested against known answers:**
  - L2: 35 ✅ and 2 🔶 (both real paraphrases), with every page right.
  - L3: #1–5 ✅ (Considerations), and every Spirit of Laws quote 🔶 or ⚠ (Nugent ≠ Cambridge), which is correct.
- **Short quotes with an aside at the start** can show 🔶 instead of ✅. That's safe: 🔶 only asks for a look.
- **Gutenberg refused automated downloads** (HTTP 503) on 2026-12-02. Avalon, Wikisource and archive.org worked. Download the file by hand into `Books/` if a site refuses.
- **Remove test downloads** from `Books/text/`: every .txt there is searched.

### Merge two overlays into one with the long template (L1 F05+F06, 2026-12-08)
**Purpose:** Two quotes close together that should read as one overlay (the box stays up while he talks between them).
**Template:** the editor lengthened the L1 sample to 61822–66052 (V13 IN key +175, OUT key +3870, static hold to about +3850). They duplicated card layers in "Text - L1 13":
- card-1 type: V4@0 (plus a duplicate on V5@0, which must be disabled)
- middle-card type: V4@2122, V5@2122, V9@2353
- last-card type: V6@1210 (plus a spare on V7@1557, disabled)
**Steps:**
1. Write a spec with `in_off`, `out_off`, `safe_b`, `sample_len` (4230), `layout: "long5"` and `scratch` past the sample's end (67000). One overlay holds both quotes' cards; the changes are the approved card changes plus the join (pause rule).
2. Run `python3 runner/rebuild_overlay.py <spec> <id> --dry`, then for real (hands off). `card_layout_long5` uses card 1 V4, then V9, then the V5 copy, then the V4 copy, then V6.
3. Run `78_bg_continue.jsx` on the range, then `79_v10_edges.jsx` to snap V10 to the cuts. Check that V10 Position is 0.5, 0.5.
4. Render every card, every change, the shrink cut and the tail.
**Gotchas (all hit on 2026-12-08):**
- **Never use QE `addTransition`** (a scripted cross dissolve). It ripple-deleted about 1,445 f of video at 19898 and shifted everything after it. The editor had to undo by hand. Change cards inside the nest instead.
- The final copy-into-place must select up to the END of the sample's clips (`sample_len`), not just its last key. Otherwise the tail pieces stay in the scratch area (fixed in `rebuild_overlay.py`).
- Plate nests only have content up to about nest frame 1829 (L1 3). A long template reaches about 4,200 f into the plate nest, so the plate goes black or disappears. The editor fixed L1 3 by lengthening its layers and its internal zoom (125 → 100 over 4488 f). Check other plates before using them with the long template.
- When a plate's internal zoom changes, every overlay using that plate needs `78` again (L1: F16 too).
- **`out_end` for the long template is the END OF THE HOLD (sample key +3870), not the overlay's last key** (L1 F18-19, 2026-12-08). The out animation then runs 107 f more (last key +3977), and the clips run 253 f past that. To keep an old overlay's exit, set `out_end = old last key − 107`. I first used F19's last key: the tail hit F20, `75_fit_edges` refused ("tail trim 224 > 90") AFTER the old clips were already removed. To finish by hand, take a second 107 f out of the static hold on the scratch stack (razor, `73`, move), then run steps 9–12 with `maxTail:150`. The frames after the last key are invisible (text blur 120, plate opacity 0). Script: `tools/finish_f1819_example.py`.
- **The paste step can re-enable layers the layout disabled** (F18-19: the V5 card-1 copy showed F05-06's "Lucretia" text over card 1). `rebuild_overlay.py` now re-applies the layout's disable ops after pasting. Always render card 1.
- `card_layout_long5` now trims the disabled V5 card-1 copy to `min(1270, card-3 start − 5)`, so card 3 can come in as early as nest ~300.
- **Check that the sample hasn't moved:** on 2026-12-08 it started at 61803, not 61822 (`50_overlay_sources.jsx` tracks 9–12 past 61000).
- **Pop at the shrink cut because the box is still growing in** (L1 F07, 2026-12-08): the cut was at 24150, but the text and border Motion Scale run 200 → 100 until 24212 (plate until 24172). The later piece is already at 100, so everything jumped. Roll the cut after the IN animation on V11–V14: on each track run `79_v10_edges.jsx {track:<10..13>, ops:[{kind:"head",start:<cut>,newStart:<new>}]}` and then `{kind:"tail",start:<first piece start>,newEnd:<new>}`, one op per call (the head first; a combined dry run reports a false block). Keys stay put. Then run `78` again and render cut−1 against cut (F07: 0.87).
- **Swap the plate on one overlay** (L1 F02 second stack → L1 7, 2026-12-08): select each V11 piece with `08_select_for_replace.jsx {track:10,startFrame,itemName}`, then Clip > Replace With Clip > From Bin (hands off). **Replace resets each piece's in point to 0 but keeps its keys in the right place. Don't slip the in point back:** the clip's own keys move with the source (`nestops in` doesn't protect them). The second piece then restarts the nest's zoom, which pops. Don't fix it with `78` (it scales the later piece below 100, and black edges showed). Run `80_bg_lead_in.jsx {seq,a,b,end,step:12}` instead. It zooms the FIRST piece up so it runs into the second's 125, and leaves the second at 100. Render the seam.
- **Overlay longer than the plate's zoom** (L1 F01: 1803 f on plate L1 1, whose zoom is 1399 f): the plate stops zooming part-way (editor note at 5:50). Don't change the shared nest. Run `78` with `"span":<overlay plate length>`. It keys a Transform on every piece, including the first, so the zoom runs 125 → 100 across the whole overlay. If the plate's edge shows near the end (it did on F01 at 100), add `"zFrom":135,"zTo":112` so it never gets that small.
- When the scripting reports overlapping clips on one track inside a nest, take it as a warning sign: Premiere glitched after the plate-nest layer extension overlapped the disabled leftovers.
**One-card text slide (list or title, not a quote) with the long template (L1 S01, Caleb 021 at 3:17, 2026-12-08):**
- Spec `quotes/L1_slide_S01.json`: one card and `changes: []`, so `card_layout_long5` takes its one-card branch. It disables every card layer except V6@1210, moves V6 to nest frame 0, ends it at 4600, and pastes the text there.
- Use plate L1 3 (the only plate with content past nest frame 1829). Then run `78`.
- The template's citation line (V8) stays in. The editor decides whether a slide keeps it.
- Blank lines in the card text collapse when the card renders. The editor adjusts the text by hand.

### Snap the text-scaling adjustment layer to cuts (L1, 2026-12-08)
**Purpose:** The "Adjustment Layer - text scaling" (V10 on L1, V9 on L3) holds the camera and any stills under it at 125 % after its last key. Where its edge lands mid-shot, the picture pops. The editor's rule (their L1 F16): move the start and the end to the nearest cut underneath, so the scale change hides in the cut. Do it only when the editor asks; otherwise the layer is theirs.
**Steps:**
1. Dump V1, V4 and V10 with `50_overlay_sources.jsx '{"tracks":[0,3,9]}'`, and the V10 keys with `54_clip_keys.jsx` (keep this as the before snapshot).
2. **Cuts:** every V1 clip edge that isn't under a V4 still, plus every V4 still edge. Count V1 razors with continuous in points too; the editor's punch-ins are cuts.
3. **For each overlay's V10 group (contiguous text-scaling pieces):**
   - The new start is the nearest cut between the previous V10 clip's (new) end and the first key + 20 f.
   - The new end is the nearest cut between the last key − 20 f and the next V10 clip's start (or the next group's head allowance).
   - The ±20 f is allowed because the cut hides the bit of ramp it clips.
   - If there is no cut in range, leave that edge and tell the editor.
4. **Apply:** `scripts/79_v10_edges.jsx '{"seq":…,"track":9,"ops":[{kind:"head",start,newStart}|{kind:"tail",start:<last piece start>,newEnd}]}'`.
   - Run the shrinks first, then the extensions. A dry run of the whole list reports false "blocked" errors, because it doesn't apply the shrinks first.
   - **Gotcha:** setting `TrackItem.start` alone slides the content, and the keys move with it. 79 sets start, then shifts the in point by the same amount, and checks start, end and in point after every op.
5. **Verify:** dump the keys again. They must be identical to the snapshot (L1: 658 = 658). Render edge−1 and edge on a few edges; each must be a visible cut. Then save (77).
**Gotcha (L1, 2026-12-08):** the L1 sample's text-scaling layer has Transform > Position 1943 × 1023 px (0.506, 0.4736), not centred. Every overlay copied from it shifted the camera up, leaving a black bar at the bottom. 45 L1 layers were reset to 1920 × 1080 (0.5, 0.5); the sample itself was left untouched. After any build from this sample, check that Position is 0.5, 0.5 on every V10 text-scaling clip.
**L1 result:** 37 edges moved on 23 overlays.
**Scale keys (L1, 2026-12-08):** the template's text-scaling Transform Scale is 125 → 105 (IN), holds 105, then → 125 (OUT). Every overlay copied before the editor fixed the template had its first key at 100. Fix with `scripts/82_text_scale_first_key.jsx {seq, track:9, name:"text scaling", skipFrom:<sample start>, value:125, dryRun}`. It sets only the first key's value, keeping each overlay's own key times and edge snaps, and it flags clips whose other keys differ (L1 02/13: the editor's 125/105/105/135, left alone). 48 clips were fixed. F22's end and F23's start were left, because there is no camera cut between those overlays (48166–48355).

### Fix overlays after the editor retimes them (marker notes) — 2026-12-03
**Purpose:** The editor lengthens, shortens or slides finished overlays by hand (e.g. to land on camera cuts) and leaves sequence markers saying what broke. Fix each one without redoing the editor's timing.
**Inputs:**
- The lecture project, open with the lecture timeline active (check it with 40/41)
- The editor's markers on the timeline
**Steps:**
1. **Read the notes:** `runner/run_in_premiere.sh scripts/44_markers_detail.jsx 60 '{"seq":"<sequence>"}'` (read-only). It lists every marker's frame, name and comment, plus the overlay clips (V6–V10) under it. The editor writes the problem in the marker **name**.
2. **Background zoom/movement:**
   - When an overlay's length changes, the BG zoom keys sit at the old piece ends, so the zoom no longer runs at template speed.
   - Measure with `15_sample_bg_zoom.jsx '{"stackStart": <first BG piece start − 81>}'`.
   - Re-key with `14_bg_zoom.jsx '{"nest":"Background Plate - L# ##","stackStart":…,"zoomFrom":125,"zoomTo":100,"zoomFrames":1399}'`. Pass the zoom values because the nest's own zoom was already moved out. It re-keys every piece across the new length at constant speed; overlays longer than 1399 f start higher so they end at 100.
   - `15` must then report 0.0000.
   - Check Uniform Scale with `37_probe_bg_transform.jsx '{"from":0,"to":<end>}'`.
   - Check only the overlay(s) the editor names. Run `15` over every overlay **only when the editor says several have changed** (the editor is usually watching the cut in Premiere meanwhile; 2026-12-03).
   - Since the editor added tracks, the plates are on **V10**: pass `"bgTrack":9` to 14, 15 and 37. Stack start = first plate piece start − 81.
3. **Text problems ("text pop"):**
   - Render real frames across the area with `18_export_nest_frames.jsx`, using the lecture sequence as `name`.
   - Find which piece shows what: per-piece source in points, and the nest's layers via `13_inspect_nest.jsx`.
   - **L2 21 case:** the editor lengthened the overlay by pulling the final text piece's head 117 f earlier (in 1081 → 964). Nest frames 964–1081 of `Text - L2 21` show an EARLIER card (#24), which flashed back between #26 pieces.
   - **Fix that worked:**
     a. `45_roll_seam.jsx '{"tracks":[8,9],"seam":34969,"newSeam":35086}'`: the final piece starts at its original nest 1081 again, with its end and keys unchanged.
     b. `48_razor_slip.jsx '{"tracks":[8,9],"at":34969,"slipIn":236}'`: razors the lengthened `21d` hold piece at its original end and slips the new tail piece to show `21d` frames 236–353. Card #26 is fully on there, and that stretch was already on screen and clean.
     c. Render to confirm: the text measured steady from 34940 to 35120.
**Output:** Overlays fixed in place, the editor's timing kept, and the markers left for the editor to clear.
**Notes:**
- **Never extend a text (or BG/border) hold piece past the source range it already showed.** Pieces made with Replace With Clip carry the template's out-transition keyframes **and animated opacity masks** shifted into their source, just past their old end. Lengthening shows them: blur-out/scale keys at clip 359–466 and a **mask wipe** (`21d` at 35050–35084).
  - Keys can be removed (`47_clear_tail_keys.jsx`, which only removes keys after a flat stretch).
  - **Masks can't be read or edited by script.**
  - So reuse a clean stretch instead: razor and slip (`48`).
- **`46_extend_nest_layer.jsx`** lengthens one layer inside a nest. It wasn't needed in the end, and `21d` V6 was restored to f317.
- **Thumbnail contact sheets made with AppKit drawing look darker** than the real frames. Compare brightness numerically, or view single `sips` thumbnails.
- **zsh doesn't split `$var` into words:** use `for n s in 02 2036 06 6499 …` or `${=var}` in loops over pairs.
- **Removed on L2 21's first `21d` piece:** keys at clip 359/433/466, out of view on both pieces. Leave them out.

### Text phase: quote cards in each text nest (DONE for L2) — 2026-12-01
**Design (from `Text - L1 16`, frames in `inspection/frames/`):**
- **Nest V8:** gold attribution line, on the whole time.
- **Nest V4:** quote card 1, centered.
- **Nest V6:** quote card 2, placed higher for longer text. Cross-fades with card 1 (linear Opacity + Film Impact blur "Amount").
- V2, V3 and V7 are leftovers that draw nothing (checked by solo-rendering each track, `26_solo_render.jsx`). V5 is a spare third card.
- **The card layers carry animated MASKS**, which scripts can't see. Measured with `quotes/ink.py` (text coverage per rendered frame), in clip time:
  - **V4 (card A):** fully on from 0 to 520, then the mask **wipes it off** between 520 and ~640.
  - **V6 (card B):** the mask **wipes it on** between ~150 and 222, then it stays fully on.
  - **V5 (card C):** fully on when slipped +310.
  - These wipes are part of the template's card change. Align them; don't fight them.
**Card setup (DONE for L2, 2026-12-01):**
1. `quotes/plan_cards.py` writes `quotes/L2_cards.json`. It maps each quote start into nest time, accounting for the hold cut, and flags any cross-fade that lands on a cut or in a grow's replayed region.
2. `scripts/27_setup_cards.jsx` runs once per plan entry. It:
   - disables leftovers (never deletes)
   - places and slips each card using base in-points read from the template nest, so re-runs are safe:
     - **incoming card V6:** clip start = E − 222, as in the template; if that's below 0, start at 0 and slip
     - **outgoing card V4:** slip = 651 − E, so its wipe-off starts at E − 131
     - **single card:** V6 slipped +240, so it's fully on from nest 0
     - **V5:** slipped +310
   - sets the template's linear fades. Outgoing: Opacity 100→0 and blur Amount 0→5 over [E−131, E−37]. Incoming: Opacity 0→100 over [E−134, E] and blur 5→0 over [E−104, E]. E is the nest frame where he starts the next quote.
3. Verify by rendering nest frames and measuring with `ink.py`. A card should read at full coverage outside its fades; during a change there's a brief dip, which matches the template exactly.
**Grow cuts must stay clear of cross-fades.** In a two-quote overlay whose hold grew, the cut at +700 can land on the change. L2 19, 24 and 27 were rebuilt with `make_overlay.sh … 2 <growCut>` at cuts +850, +950 and +920 (`GROW_CUT` map in `plan_cards.py`).
**Result:** 32 text nests, 41 cards (37 quotes; L2 21's split nests repeat #24, #25 and #26), 0 failures. The paste list is `quotes/L2_paste_list.json`: nest, layer, frame to show, and exact text per card.
**Rules (user, 2026-12-01):**
- A single-quote overlay shows one card for the whole time, with no fade on or off; the stack's own in/out handles that.
- In multi-quote overlays the cards cross-fade as he starts the next quote.
**Limitation:** a script can't set the text of native Premiere text graphics; "Source Text" reads as a binary blob, and writing it fails or blanks the layer according to Adobe forum reports. MOGRT text *is* scriptable.
**✅ Hands-off paste (BUILT and working, 2026-12-01):** `python3 runner/paste_all.py [from] [to]` runs over `quotes/L2_paste_list.json` and logs to `inspection/paste_log.txt`. **Hands off during the run.** Per card:
1. `28_prepare_card.jsx` (isolate) opens the nest, temporarily disables the OTHER card layers so the click can only hit this card, selects the card and parks at `show_at`.
2. Render the nest frame (`18`) and measure the placeholder text (`measure_lines.py`, `ink.py`).
3. `runner/paste_text.sh x y "<text>"` copies the text with `pbcopy`, brings Premiere forward, double-clicks the card in the Program Monitor (a JXA CGEvent with click count 2), then ⌘A, ⌘V, Esc.
4. Render again. The text must have changed (ink differs), or the run stops.
5. `29_shift_text.jsx` moves the Text component's Position Y so the bottom line's top is at row 1052. Re-render and check within ±2 px.
6. `30_unhide.jsx` re-enables the other cards.

**Program Monitor geometry is found automatically** (since 2026-12-02): at the first card of each run, `paste_all.py` calls `locate_monitor()` → `quotes/find_monitor.py`. That takes a screenshot of the MAIN display, finds the black video area of the open text nest, and checks its aspect is 1.70–1.86. Any panel layout works, but the Program Monitor must be **visible on the main display** and not covered. (The old hard-coded `PM_X0/PM_Y0/PM_S` are only defaults.)
**Needs:** VS Code with Accessibility AND Screen Recording permission (both granted 2026-12-01).
**L2 result (2026-12-01):** all 41 cards pasted hands-off and placed on the center rule (rows 1051–1052).
- **Final check:** rendered the lecture at the middle of all 37 quotes into contact sheets (`inspection/frames/sheet_1..4.png`). Every overlay shows the correct book text at the correct moment.
- **Hiccups during the run, all caught by checks:**
  - An 8-line card (L2 10) ran below the measured area. Placement now repeats until it lands.
  - L2 21's third card had a wrong `show_at`. It only exists from nest frame 1081; fixed to 1200.
- **For the user to judge:** very long cards reach up toward the border header. L2 10 (8 lines) touches "MONTESQUIEU ON ROME"; L2 25 (7 lines) and L2 18, L2 19 card 2 (6 lines) are tall. A smaller font size for those cards is a manual design call.
**Gotcha:** `ink.py` had no `__main__` guard, so importing it ran its CLI on the loop's arguments. Fixed.
**Previous plan (kept for reference):**
- **Needs:** VS Code with **Screen Recording** permission (System Settings → Privacy & Security → Screen Recording), plus a VS Code restart. Accessibility is already granted.
- **Plan, per card in `quotes/L2_paste_list.json`:**
  1. Open the nest and park the playhead at `show_at`.
  2. Select the card clip.
  3. `pbcopy` the text.
  4. `screencapture` and find the card's text in the Program Monitor.
  5. Double-click it with a CGEvent click (clickCount 2) via JXA.
  6. ⌘A, ⌘V.
  7. Render the nest frame to confirm the new text.
  8. Auto-place it (bottom-line rule below).
- **Test on ONE card while the user watches before running all 41.** Stop and report any card that fails, so the user pastes that one by hand.
- **Fallback:** the user does double-click, ⌘A, ⌘V and clicks Next, with Claude preparing each card.
**Card text rules (user, 2026-12-01, revision 2):**
- **No quotation marks around the quotes.**
- **Attribution line (user, 2026-12-02, supersedes the old style):** `Montesquieu, ` + the book title **in italics, with NO quotation marks** (gold small caps kept). It can't be typed by script: the editor fixes ONE nest per book by hand, then `runner/copy_layer.py "<fixed nest>" V8 <other nests…>` copies it (see Changelog 2026-12-02).
- **Font size stays the same on every card.** Lines are balanced and kept inside the **middle third** of the frame (≤ 29 characters ≈ 1,280 px, measured at ~42 px per character). The line breaks are inserted in the pasted text, which acts like narrowing the text box.
- **⭐ REFERENCE STYLE: the user's hand-styled L2 03 card (2026-12-02). Match this; it supersedes the middle-third / block styles below.** Measured from a render (`line_extents.py`):

  | Line | Width | Characters | Words | Text |
  |---|---|---|---|---|
  | 1 | 2,668 px (69%) | 60 | 9 | `…in Carthage everything the public could give to individuals` |
  | 2 | 2,236 px (58%) | 53 | 9 | `was for sale, and all service rendered by individuals` |
  | 3 | 1,150 px (30%) | 27 | 6 | `was paid for by the public.` |

  - The bottom line's top is at row 1053, so the center rule still holds. Spans x 590–3258; about 43 px per character.
  - **Rules taken from it:**
    1. **Wide lines:** use the template text box width (~2,700 px, ~62 characters). Lines may extend into the outer thirds. NOT a narrow block.
    2. **First line as full as possible.**
    3. **Last line has about 4+ words.** The line before it can be shorter to make that happen.
    4. **Break at natural phrase boundaries.** Line 2 could have held "was", but they broke before it so the last line starts its phrase ("was paid for by…").
  - **At this width no quote exceeds 8 lines** (longest: #10 at 8, #21 at 7), so **no quote needs splitting into parts**. The split-card plan was based on the narrow middle-third width.
- **⭐ FINAL LINE-BREAK RULE (2026-12-02).** It reproduces BOTH of the user's hand-made cards exactly, L2 03 and L2 18 (their L2 18 is the plain box wrap). `balanced()` in `plan_text.py`:
  1. **Fill each line** to the text-box width (~2,700 px; the planner uses ≤ 2,660 *estimated* px).
  2. **If the last line has fewer than 4 words or is narrower than 40% of the first line,** pull words down from the line above until it reads as a proper line.
  - ~~No phrase rules~~ **SUPERSEDED 2026-12-03 by the client rule (Caleb, L1 review; user: "all lectures"):** no line ends on a weak word (article, conjunction, preposition, possessive, bare pronoun: `NO_END` / `weak_end()` in `plan_text.py`) unless it ends in punctuation; weak words are carried to the next line, and the short-last-line fix never leaves one at a line end. Verbs are fine. A specific note from the client wins over the rule (L1 card 22 ends a line on "from" because note 080 asked for it).
  - **REFINED 2026-12-03 (user's Text L1 07 fix, user chose "full even lines first"):** full, even lines come first. `the / a / an / and / of` are ALWAYS carried off a line end (`ALWAYS_CARRY`; Caleb named these). Any other weak word ("his", "its", "by", "in"…) is carried only if the line left behind stays ≥ 85% of the box (`FULL`); otherwise it stays at the line end. The first word of a new sentence ("…peoples. Thus") doesn't hang at a line end either: it is carried down when the line left behind, now ending at the full stop, stays ≥ 75% (`FULL_AT_STOP`). Test: the L1 07 text at 2660 must give the user's 6 lines exactly ("…Romulus and his / successors … neighbors. / Amid … spoils / of grain … peoples. / Thus originated … were / the main cause … attained.").
  - **USER JUDGEMENT (2026-12-03, L2 21–21d): fewest lines first, then as even as possible.** A weak-word or sentence-start move must never add a line. When there's a choice at the same line count, end lines at punctuation (commas, clause and sentence ends). The user's L2 21c reads: "And since citizens were such only by a kind of fiction, / since they no longer had the same magistrates, the same walls, / the same gods, the same temples, and the same graves…", which is 3 lines and every line ends at punctuation. This is NOT the retired comma rule, which broke early at a comma and ADDED short lines. `balanced()` doesn't fully do this yet (a scoring version tuned on 3 cards didn't converge), so for now apply it by judgement on the proofreading sheet.
  - **Nest hand-offs must match exactly:** the same card continues across a cut (L2 21 V6 → 21b V4; 21b V6 → 21c V6 → 21d V4). Same text, same breaks, same rows (compare `measure()` line rows; fix with `29_shift_text.jsx` dy). V4 and V6 text boxes differ in width, so text that fits one can wrap in the other: render both.
  - **Width is estimated per letter** (`px()`: narrow / normal / caps / wide classes, 103.6 px per unit, calibrated on 13 measured lines, ±50 px). Pure character counts let a line overflow the box and wrap by itself (L2 07).
  - **Long quotes:** more than 7 lines → split into two cards that fade one to the other. At this width only #10 splits.
  - **The paste loop checks** that each card renders with exactly the planned number of lines.
- **⭐ LEARNINGS FROM THE USER'S REVIEW (2026-12-02). All are built into the pipeline.**
  - **Line breaks:** `balanced()` reproduces all three hand-made cards exactly (L2 03, L2 04, L2 18). ~~Added from L2 04: if a middle line comes out short and the line above has a comma, break the line above at that comma and refill, so the shorter line ends at punctuation and the next one is full.~~ **RETIRED 2026-12-03** (user, Text L1 07: "the always line break on a comma rule isn't correct"). `COMMA_RULE = False` in `plan_text.py`.
  - **Tall cards (6+ lines) sit one line lower:** the second-to-last line's top is on the center rule (row 1052), so the bottom line is at 1169. Implemented in `paste_all.py` (L2 18). The user eyeballed L2 19b at about half a line lower; that's fine too.
  - **Reading time:** the last card of an overlay must be fully readable for ≥ 64 f (~2.7 s) before the out transition. Otherwise the out may start up to a second or two after the quote ends. `plan_cards2.py` flags it, and the extra frames go in `quotes/L2_hold_extra.json` (the sheet builder adds them). L2 13 got +87 f, out at ~15:26:10.
  - **Small manual nudges are fine:** L2 23 was moved down 30 px by request.
  - **Cards the user styled by hand: L2 03, L2 04, L2 18 (since dropped one line), L2 19b, L2 25.** Never re-paste these without asking. **Enforced since 2026-12-03:** list them under `"hand_styled"` in `config/lecture_L<n>.json`; `paste_all.py` refuses a paste list that contains one unless the nest is named in `ALLOW_HAND="Text - L2 04,…"` (set only after the editor says yes).
- **Rebuilding ONE overlay in the middle of the timeline:**
  - The build pastes at full template length first, so it overlaps the next overlay whenever the hold was shrunk. Remove and rebuild **in order every following overlay up to the first gap of at least 1378 f** (e.g. rebuilding L2 13 meant L2 13–17).
  - Remove with a range covering whole stacks (`from` = stack start, `to` = stack end): the second pieces start 310+ f in.
  - `make_overlay.sh` now has `pipefail`, so a refused paste stops the build. Before this fix, a refused paste let the replace step swap nests onto the NEXT overlay's clips (it hit L2 14; repaired).
  - Card text survives a rebuild because the nests are reused. Re-run `34_setup_cards_seq.jsx` for the rebuilt nests afterwards.
- **Line breaks (user, revision 3, superseded):** lines don't have to be equal or narrow. Fill each line to the full middle-third width; only when the last line would have **fewer than 4 words**, narrow the card just enough (same line count) to fix it, falling back to the most even break. Implemented in `balanced()` in `plan_text.py`.
- **Max 8 lines per card** (the bottom line sits on center; more would hit the border header). Longer quotes are **split into parts**, and the next part fades in when he starts reading it.
- **Plan:** `quotes/plan_text.py` writes `quotes/L2_card_text.json` and `quotes/L2_card_text_review.md`. `OVERRIDES` holds hand-chosen split points; `UNSPOKEN` covers parts he never reads.
- **#32 (user):** the skipped middle sentence becomes "…" on screen; there's no time to show it.
- **Card changes are SEQUENTIAL and use the template's own layers (user, 2026-12-01).** Each layer's built-in fade + mask is used, and the next text fades on as soon as the previous one is off, as he says it. At each change T (the frame he starts the next part), the previous card's off animation **ends** at T and the next card's on animation **starts** at T.
  - **Layer animations, measured in clip time with `31_solo_layer_frames.jsx` + `ink.py`:**

    | Layer | Animation | Role |
    |---|---|---|
    | V4 | off ends at 614 | first card |
    | V5 | on visible from 250, full at 303; off 576 → ~620 | middle card; disabled in the template |
    | V6 | on visible from 150, full at 222 | last card |
    | V9 | copy of V5 (Edit → Copy/Paste in the nest, `36_target_paste.jsx`) | second middle card; only L2 24 needs it |
    | V6 slipped +240 | always on | single card |

  - **Plan:** `quotes/plan_cards2.py` writes `quotes/L2_cards2.json` and `quotes/L2_paste_list2.json`. Setup: `scripts/34_setup_cards_seq.jsx`. Paste: `PASTE_LIST=L2_paste_list2.json runner/paste_all.py`.
  - **After the paste:** `scripts/35_finish_middle.jsx` razors each middle card where it's static and slips the tail, so its fixed off animation ends exactly at the next change. Long holds are filled with static slices.
  - **Hold cuts must not touch a text change.** `plan_cards2.py` checks every change window [T−94, T+72] against the cuts and replays, and suggests clear cut positions (`quotes/L2_cuts.json`). Both make_overlay and 11 accept a `cut` argument.
    - Rebuilt at new cuts: L2 04 (+565), L2 18 (+730), L2 24 (+520), L2 27 (+310).
    - **L2 19** had no clear spot, so it uses cut +420 and a second text nest, `Text - L2 19b`, for the text after the cut (L2 21 method).
  - **Line breaks** are pasted as `\n` and keep the template's 117 px line pitch. Measured lines stay inside x 1280–2560.
**Text placement rule (user, 2026-12-01):** the top of the quote's **bottom line** sits on the screen's horizontal center, so longer quotes grow upward.
- Calibrated from the user's examples with `quotes/measure_lines.py`: the last line's lettering starts at **row 1052 of 2160** (28 px above center) for both the 2-line and the 4-line example. Line pitch is 117 px.
- **Auto-placement after each paste:** render the card frame (`18_export_nest_frames.jsx`), measure the last line, then shift the Text component's Position Y by (1052 − measured top) / 2160.
**On-screen text:** `quotes/L2_screen_text.md`, matched word for word to the book.
- **Source:** `books/Montesquieu - Considerations on the Causes.pdf`, the Lowenthal translation, 158 pages.
- **Extracting the text:** run `quotes/extract_book.sh "books/<book>.pdf"`. It uses macOS PDFKit via JXA (no installs needed) and writes `books/text/<book>.txt` with a `=== PAGE n ===` line before each page. No PDF tools are installed, and Python lacks PyObjC.
- **Conventions:** a leading or trailing "…" means he starts or stops mid-sentence; footnote markers are dropped; page numbers are kept for checking.
- **Skipped words (user, 2026-12-01):** where he skips words or a sentence *inside* a passage, the card shows the **full book text** (e.g. L2 #10, #32).

### Add a new overlay stack (fully scripted, SUPERSEDED: can't copy masks) — 2026-12-01
**Purpose:** Build a new overlay stack with its own duplicated nests, the same effects, and identical in/out keyframes. No manual steps.
**Inputs:** Lecture timeline active in Premiere. The first overlay stack sits on V6–V10 and is used as the template. The runner panel is open.
**Steps (Claude runs each through the runner):**
1. **`02_prep_new_overlay.jsx`**
   - Duplicates the Text and Background Plate nests, e.g. `Text - L2 02` and `Background Plate - L2 02`.
   - Files them in `TEXT OVERLAYS/TEXT` and `TEXT OVERLAYS/BG`.
   - Computes the target frame: end of the first stack + gap.
   - Stops without changing anything if the names already exist or the target space isn't empty.
   - Edit `CFG` for the lecture number, overlay number and gap.
2. **`04_build_stack.jsx`**
   - Places each layer at the same offset from the stack start, with the same in point and length. Set `CFG.targetFrame` and `CFG.sources`.
   - Adds the effects in the same order.
   - Copies every setting and recreates every keyframe at the same offset.
3. **`03_verify_overlay.jsx`** (read-only) compares each layer's keyframe offsets in the new stack against the first stack. Report: `inspection/03_verify_result.txt`.
4. Re-run `01_inspect_timeline.jsx` and compare every setting and keyframe value between the two stacks.

**To undo a stack:** `06_remove_stack.jsx`. Set the `FROM_FRAME`/`TO_FRAME` range. It removes V6–V10 clips in that range, any audio above A2, and empty audio tracks above A2.
**Output:** A new overlay stack with its own nests, plus verification reports.
**Gotchas learned (2026-12-01):**
- **QE `addVideoEffect` inserts at the top** of the effect list (just below Motion/Opacity), so effects must be added last-to-first.
- **Placing a nest by script also places its audio.** The script locks A1–A2 first, so Premiere puts that audio on new tracks instead. It then deletes those clips and tracks (QE `removeAudioTrack`) and checks that A1–A2 are unchanged.
- **Colorista V "White Balance"** is stored as a value the script can't copy exactly; it came through as 4294967295. Everything else matches, 158 of 159 settings. Check the BG colour visually.
- **Keyframe easing (bezier/ease) can't be read** by ExtendScript, so new keys may come out linear even if the originals were eased. Check visually.
- **The Transform "Scale" label** on the adjustment layer may show as "Scale Height" on the copy. Same keys, label only.
- **BLOCKER (2026-12-01):** the template uses an animated **Opacity mask** that moves on and off. Masks can't be read or created by ExtendScript or UXP; the scripting API's Opacity effect lists only Opacity and Blend Mode. Keyframe easing doesn't come across either. The scripted rebuild therefore does **not** match the template. Use copy/paste and Replace With Clip instead; `04_build_stack.jsx` is kept for reference only.
- **Colorista V is being replaced with Lumetri** on the template BG (user decision 2026-12-01).
- **Fallback if scripting can't copy something:** copy/paste the stack, then Option-drag the new nests onto it (Replace With Clip), which keeps the effects.
- **Stack layout (L2 template):**

  | Track | Contents | Duplicated? |
  |---|---|---|
  | V6 | `Adjustment Layer - text scaling` | No |
  | V7 | Background Plate nest | Yes, per overlay |
  | V8 | `Border` nest | No, shared, at the project root |
  | V9 | Text nest | Yes, per overlay |
  | V10 | The same Text nest again | Same copy as V9 |

- **Keyframes are staggered on purpose,** but always at fixed offsets. In keys are measured from the stack's start, out keys from the stack's end.
- **Key times from the scripting API are source-media time.** Timeline frame = clip start + (key time − clip in point).

### Apply a client review to overlays built by hand (L1) — 2026-12-03
**Why:** L1's overlays were built by hand by the editor (not from the sample-overlay pipeline), and the client (Caleb) sent 125 timecoded notes. Only the text-overlay notes are ours.
**Steps:**
1. **Triage the notes** into `quotes/L<n>_review_notes.md`: A all overlays, B timing, C line breaks/wording per card, D new text elements, E backgrounds, F not text (left alone). Note TC = sequence timecode; frame = TC × fps.
2. **Map the timeline** (read-only): `scripts/50_overlay_sources.jsx '{tracks:[10,11,12,13]}'` → track, start, end, clip name, **source nest name**, disabled. ⚠ The clip name on the timeline can differ from the nest it shows (L1: clip "Text - L1 13" at 3113 shows nest "Text - L1 01"): always use the source projectItem name. Save as `quotes/L<n>_overlays.tsv`.
3. **L1 layout (hand-built):** V10 adjustment "text scaling", V11 Background Plate- L1 #, V12 Border, V13/V14 Text nests, V15 "Adjustment Layer - Rack Focus" (21 clips), V9 lower thirds. Cards are V4/V5/V6 in each nest, attribution V8. "Text - L1 16" is a real overlay in the L1 project (the template guard in 31/33 is relaxed only when the project name contains `_L01_`).
4. **Inventory the cards:** `LECTURE_CONFIG=config/lecture_L<n>.json python3 quotes/inventory_cards.py quotes/L<n>_overlays.tsv` solo-renders every card layer and records when each is visible (`quotes/L<n>_inventory.json`). Read each card's text from a render at its show frame.
5. **Book-exact wording:** diff each card against the book with `sources.py` (`Book`, `best_match`, word diff). The diff ignores punctuation, so take the final text from the book excerpt itself (drop PDF footnote markers like "works1", "authors5"). L1: 25 of 34 hand-typed cards differed from the book.
6. **Line width:** measure the hand-built cards (same font size as L2 here: `px()` within 3%). L1's box was ~2,870 px wide; Caleb's "too wide" notes → re-break at the house width 2,660 with `balanced()`. Apply the client's specific line notes by hand in `quotes/L<n>_breaks_override.json` (must join back to the exact text).
7. **Proofread sheet** `quotes/L<n>_screen_text_review.md` → editor OK → paste list `quotes/L<n>_paste_list.json` → `LECTURE_CONFIG=config/lecture_L<n>.json PASTE_LIST=L<n>_paste_list.json python3 runner/paste_all.py [a b]` (hands-off; test 1 card first). ⚠ Hand-built cards have **different paragraph-box widths** (L1 05 ~2,060 px, L1 25 V4 ~2,000, L1 29 ~2,450, vs 2,870 elsewhere): a planned line wider than the box wraps. Run with `PASTE_TRIES=10 PASTE_STEP=80` so the loop re-breaks narrower until it fits; then check that any auto re-broken card still honours the client's line notes and re-paste a hand break with `PASTE_TRIES=1` (it stops instead of re-breaking). A client note to move text up beats the tall-card rule (L1 29 V4: `29_shift_text.jsx` dy −117).
8. **"No rack" notes:** disable (never delete) the exact V15 clips: `scripts/49_set_clip_enabled.jsx '{seq, track:"V15", starts:[…], enabled:false}'` (dry run first).
9. **Max 6 lines (client, 2026-12-03, all lectures):** `MAX_LINES = 6` in `plan_text.py`; longer quotes split into two cards as evenly as possible (`split_text()`, sentence breaks first). In a hand-built nest the second card goes on a free card layer (L1 19/21/22: the editor's disabled leftover V6) with `scripts/52_card_change.jsx '{nest, out:"V4", in:"V6", E}'` (enables it, sets the house linear cross-fade: out Opacity/blur over [E-131,E-37], in Opacity [E-134,E], blur [E-104,E]); then paste both halves.
   - ⚠ **Time card changes to the ON-SCREEN window on the lecture timeline, not the nest clip.** L1 overlays are only visible from about nest 250–330 to 880–1050 (render the lecture every 100 f to see it). Without a transcript, split the visible window by word count; a client TC note ("transition at this pause", L1 087) beats the estimate.
10. **Move an existing card change** (linear keys only): `scripts/56_shift_card_change.jsx '{nest, out, in, d}'` shifts the outgoing card's last two Opacity/blur keys and the incoming card's fade-in keys by d (adds new keys before removing old ones: removing every key can switch the animation off). L1 13 (−24, note 057), L1 16 (−72, note 079).
    - **PREFERRED (2026-12-04, L3 04): move the CLIPS, not the keys.** `scripts/70_shift_card_change_clips.jsx '{nest, out:"V4", in:"V6", d:-72, razorAt:500, back:"<lecture seq>", dryRun:true}'`. The outgoing card is razored at `razorAt`, which must be inside its static hold, after the intro wipe and before the fade-out. Only the right piece is slipped by -d, so the fade-out keys and masks play d earlier while the intro stays put. The incoming card clip is moved by d (keys and masks ride along) and its end is put back. No keyframe is edited. Run the dry run first. Check with `13_inspect_nest.jsx`: same key values, times shifted by d. Then render the razor seam (two frames either side should be identical) and the new change. Pick d so the incoming card is fully on, mask wipe included, before he starts reading it (mask finishes about when Opacity reaches 100).
    - **CAUTION (2026-12-04, L2 19b): the text layers in the template stack carry masks, and the masks have their own keyframes.** Moving only the Opacity/blur keys leaves the mask reveal at the old time, so the card still comes on late. On 19b, card 2's opacity keys were moved to 363–497, but renders showed it only appearing at about 500–560. Before moving any card change, look at the masks too (open the clip's effect controls; the masks don't show up in the Opacity/Amount key list). The safest course is to tell the editor and let them retime it by hand. For L2 19b the editor fixed the timing themselves.
    - **56 bug:** it shifts the outgoing card BEFORE checking the incoming card, so a refused run (`would start before its clip`) has already moved the outgoing fade. Re-read the keys after any error.
    - **Head-trim gotcha:** after moving a graphic clip's `start` earlier, the DOM `inPoint` stays stale and the keys stay on the media. Check timing only on rendered frames.
11. **"No movement, just blur" / "layer pop in":** `scripts/55_flatten_in_scale.jsx '{seq, start, tracks, comp, prop, value}'` changes only the VALUE of the first scale key (times/easing untouched). Overlay in-zoom: tracks V11–V14, Motion > Scale → 100 (L1 05/07/24). **Pop in** = the V10 "Adjustment Layer - text scaling" clip starts mid-shot with Transform > Scale Height already 125 until its first key, so the camera jumps 25% (hidden elsewhere by a camera cut): set that first key to 100 (`comp:"Transform", prop:"Scale Height", tracks:[9], value:100`; L1 11/12/13/24).
12. **Verify from the LECTURE timeline with all layers on**, not only nest renders with other layers hidden (paste checks isolate the card). Read-only helpers: `51_nest_clip_state.jsx` (disabled flags/params in a nest), `53_list_seq_lengths.jsx` (plates and contents), `54_clip_keys.jsx` (timeline keys of clips in a range). ⚠ Once, L1 29 V4's pasted line breaks were found reflowed later (cause unknown): re-check every card from the lecture at the end of a session.
13. **Background swap:** `39_close_other_sequences.jsx` (makes the lecture active) → `08_select_for_replace.jsx {track:10, startFrame, itemName}` → `runner/menu.sh Clip "Replace With Clip" "From Bin"`; check with `50`. Prefer plates not used yet (L1: plate 8 was unused).

### Merge two overlays into one with a card change, from the sample overlay (L1 11 + 12) — 2026-12-07
**Purpose:** Replace two back-to-back overlays with ONE overlay whose text cross-fades from the first quote to the second, built from the sample overlay the editor parks at the end of the edit.
**Inputs:** the two old overlays (their exact text in `quotes/L<n>_paste_list.json`; render them to confirm what's on screen and diff against the book), a multi-card sample at the end of the edit, the transcript.
**Steps (L1 layout: V10 adjustment, V11 plate, V12 Border, V13/V14 text nest):**
1. Read the sample's timeline keys (`54_clip_keys.jsx`) and the sample text nest's card keys (`13_inspect_nest.jsx`). ⚠ L1's sample used the nest `Text - L1 13`, the SAME nest as the real L1 13 overlay: never edit it, clone it.
2. Timing: overlay in-start = old first overlay's in-start; out-end = old second overlay's out-end. Stack start P = in-start − (sample in-key offset); hold change Δ = target out-end − (P + sample out-end offset). L1 11+12: P = 14999, Δ = −265.
3. `19_clone_nest.jsx {src:"<sample text nest>", name:"Text - L1 11-12", binPath:["TEXT OVERLAYS","TEXT"]}`.
4. Clear the space: `73_remove_range.jsx {seq, tracks:[10,11,12,13], from, to, dryRun}` (timeline only; nests stay in the bin). Dry run first.
5. **Hands off:** `07_select_for_copy.jsx {targetFrame:P, templateFrame:<sample V13 start>, firstTrack:9, lastTrack:13}` → `menu.sh Edit Copy` → `Edit Paste`.
6. **Hands off:** Replace V13/V14 with the new nest and V11 with the plate (`08_select_for_replace.jsx` + `menu.sh Clip "Replace With Clip" "From Bin"`). L1 11+12 kept L1 11's plate, `Background Plate- L1 10`.
7. Shrink: `helpers/nestops.jsx` razor V10–V14 at two frames inside the static hold AFTER the card change (L1: P+1440 and P+1705), `73` removes the middle pieces, `nestops` move the right pieces by Δ.
8. Card change inside the new nest (clip moves only, no keys): disable the unused middle card (V5), move the last card (V6) so its fade-in ends at E (the frame he starts quote 2; here the old overlay's sharp frame, 16228 → nest 1229), razor the first card (V4) at 500 and slip the right piece (`nestops` op `in`) so its fade-out ends ~65 f before E, as in the sample.
9. **Hands off:** paste the text (`LECTURE_CONFIG=config/lecture_L1.json PASTE_LIST=<list> PASTE_TRIES=1 runner/paste_all.py a b`; the range is end-exclusive). ⚠ A razored card is TWO clips, and each needs the text: paste once per piece (show_at in each piece). `28` and `29` now act on the clip under the frame (`at`).
10. Verify from the lecture timeline: render the fade-in, both sides of every razor (they must match), the card change and the fade-out. Then `39` to close nest tabs.
**Output:** `Text - L1 11-12`, stack 14999–16629 (V10 to 16702). Card 1 sharp at 15398; change moved into his interjection (editor's note): card 1 off 15901–15995, landing on the 23 f pause at 15991–16014 before "But he then makes this really interesting remark", card 2 sharp at 16060; out-end 16627.
**Where to put the change (editor, 2026-12-07):** in his commentary between the quotes, at a natural pause, not right as he starts quote 2. Find pauses by rendering the dialogue track (`67_export_track_audio.jsx {from,to,tracks:[1],out}`) and listing runs under −40 dB; take the longest one at a change of thought. Then shift: V4 right piece `in` += −d, V6 `move` d.
**Notes:** About 1.5 s between cards with only the attribution showing (card 2's mask wipe starts ~16185), the same spacing as the sample. Move V6 earlier to tighten it.

### Rebuild hand-built overlays from the sample overlay (L1, in ROUGH-CUT_1.2) — 2026-12-07
**Purpose:** Replace each hand-built quote overlay with an exact copy of the sample stack (V10 text scaling, V11 plate, V12 Border, V13/V14 text nest), keeping the overlay's on-screen timing, plate and text, so every overlay has the same keys and card layout and later notes are one-command fixes.
**Inputs:** a backup of the sequence first (`76_duplicate_sequence.jsx`; L1 works in 1.2), the sample at the end of the edit, `quotes/L1_rebuild.json` (seq, sample_v13, sample_nest, scratch, lecture_config, overlays[]).
**Per overlay spec:** `id`, `old_from`/`old_to` (range holding the old V10 "text scaling" + V11–V14 clips), `in_start`/`out_end` (the old V13 first/last Motion Scale key, from `54_clip_keys.jsx`), `plate`, `cards[{text}]`, `changes[]` (timeline frame each next card is fully on).
**Command:** `python3 runner/rebuild_overlay.py quotes/L1_rebuild.json <id> [--dry]`, about 4 min, **hands off**. Build in timeline order: each placement fits its head against the previous (already rebuilt) overlay.
**What it does:** clone the sample text nest as `Text - L1 <id> R` (reused if it exists) → card layout by clip moves (1 card: V6 moved to 0 and extended; 2 cards: V4 razor + slip, V6 at the change) → make the lecture active (`39`) → copy the sample to the scratch area (66000) → Replace V13/V14 + V11 → shrink the hold (cut at +400 or after the last change) → remove the old overlay (V10: only "text scaling" clips, never ZOOM) → paste the text → `75_fit_edges.jsx` razors off pre/post-roll that would overlap a neighbour → `74_select_range.jsx` + copy/paste into place → **check V13's first Scale key == in_start** (stops and keeps the scratch copy if not) → clear scratch.
**Verify:** render before (from 1.1) and after (1.2) at the middle of each overlay, plus the hand-offs between neighbours.
**Gotchas (2026-12-07):**
- **Setting `TrackItem.start` MOVES a clip; it doesn't trim it.** The first L1 04 placement landed 113 f late and clipped old L1 05's V10 head. Trim by razor + remove (`75` now does).
- `19_clone_nest` returns "already exists" without throwing; nest steps leave the nest active, so reopen the lecture (`39`) before selecting/copying.
- **The paste lists can be older than the screen:** the editor re-broke L1 05 by hand after the last paste. Read each overlay's text from the BEFORE render and use those line breaks.
- Not re-applied on purpose (editor, 2026-12-07): Caleb's "no movement, just blur" Scale fix (05/07/24) and the V10 pop fixes. The editor handles rack/pops after the rebuild.
**Done:** L1 03, 04, 05 (2026-12-07), matching the old keys exactly (03: 7213/7437 → 7560/7667; 04: 7741/7965 → 8104/8211; 05: 8331/8555 → 8694/8801).

### Tidy up: close all nest tabs, leave the lecture timeline open — 2026-12-02
**Why:** many scripts open nests as timeline tabs (cloning, card setup, rendering nest frames, pasting).
**Command:** `runner/run_in_premiere.sh scripts/39_close_other_sequences.jsx 600 '{keep:"<lecture sequence name>"}'`
- It closes every sequence tab except `keep` (using `Sequence.close()`, or QE `close()` on the active sequence as a fallback), then makes `keep` active.
- Closing only closes the tab; the sequences stay in the bins.
- Run it at the end of a session. Check with a screenshot of the timeline tab row.

### Pull public-domain art for the disabled V1 areas (L2) — 2026-12-03
**Purpose:** Find paintings, engravings and maps that fit what the professor is saying wherever the editor disabled the camera on V1 (the B-roll gaps), and put them in the archival folder.
**Inputs:** the lecture timeline (disabled V1 clips), the transcript in `transcripts/`, and the editor's rules:
- Sources: **Artvee and Wikimedia Commons only, public domain only.**
- Order of preference: paintings first, then engravings, then maps where they fit. **No photos, statues or building photography.** **No political cartoons or caricature prints** (Rowlandson, Gillray, satirical broadsides) (editor, 2026-12-04). Portraits are OK but use them sparingly; favor scenic imagery (scenes, places, events) over a portrait (editor, 2026-12-04). This is for V4 stills only; background plates stay no-portraits.
- Each image stays on screen **6–10 s**, with **at least 2 images per area** (3 for areas over 20 s).
- Prefer large files. A small but very good image is OK; the editor can upres it in Topaz.
- Folders: `06_Archival/L<nn>/wiki` for Wikimedia, `06_Archival/L<nn>/artvee` for Artvee, plus the editor's own `jon picks`. **Keep the original file names** so every image can be traced back to its source.
**Steps:**
1. List the disabled V1 clips: `runner/run_in_premiere.sh scripts/50_overlay_sources.jsx 120 '{"tracks":[0],"seq":"<lecture seq>"}' | grep -i disabled`.
   - Merge touching clips into areas.
   - For each area, compute images = max(2, ceil(seconds/10)) and attach the transcript text it covers.
   - Saved as `tools/art/areas.json` (L2: 21 areas, 5.7 min). The last area (45:11, "that's a cut on lecture two") is after the lecture end and is skipped.
2. Write about three search queries per area from what he says: the subject, plus "painting" or "map" (`queries.json`).
3. Run the searches with `tools/art/batch.py`, which calls `wm.py` and the Artvee site search.
   - `wm.py` searches Commons (`generator=search`, `filetype:bitmap`, namespace 6) with a generic User-Agent, waits 3 s between calls and backs off on 429.
   - It keeps only items whose LicenseShortName is "Public domain" or "PD…".
4. **Look before choosing.**
   - `thumbs.py` (picks listed in `pick.json`) and `more.py '{"tag":"query",…}'` build labelled contact sheets of 420 px thumbnails.
   - `av.py` does the same for Artvee item pages (og:image). It also prints the sizes: about 1800 px standard, plus the HD size for signed-in users.
   - Reject: frames or gallery shots, costume plates, cassone or fresco panels with ornate borders, Flickr photos of paintings, off-topic matches.
   - Check the editor's own folder so you don't duplicate their picks.
5. Download the Wikimedia originals with `dl.py`, which reads `final_resolved.json` (area → exact file titles).
   - It re-checks each licence, skips anything not PD, saves under the original name and logs to `dl_log.json`.
   - Set the destination per lecture with `ART_DEST="…/06_Archival/L0#/wiki"`; it defaults to L02/wiki. Run it from the work folder that holds `final_resolved.json`, without `python3 -I` (PIL and the `wm` helper need the normal path).
   - Search tip: `more.py` queries are AND searches over Commons text, so long queries return nothing. Use 2–3 distinctive words ("Ecnomus", "Carthage Dido building"). For small prints (lubok), use `wm.py "query"`; `more.py` drops anything under 1.2 MP.
6. **Artvee: Claude does not download.** Full resolution needs the editor's premium login, so Claude never uses their account or cookies.
   - Claude lists the Artvee item links. The editor downloads them signed in into `artvee/`.
7. Write the picks sheet (`06_Archival/L<nn>/L<nn>_art_picks.md`): area timecode, length, seconds per image, files, artist, date, source page.
8. **Place on V4.** All archival goes on V4. The editor's look stacks three layers above each still: a paper texture on V5, an adjustment layer on V6 and a ZOOM on V7.
   - First run `scripts/62_track_occupancy.jsx {seq, ranges, all:true}`, so you only fill areas the editor hasn't covered.
   - Then run `scripts/63_place_stills.jsx {seq, track:"V4", bin:"L02 Archival (Claude)", blend:18, items:[{file,start,end,w,h}], dryRun}`, with a dry run first.
   - The script refuses any overlap and checks that no other clip moved. It imports into its own bin, sets Scale = fill frame × 1.08 (stills scale from source pixels, like the editor's) and copies the editor's Opacity blend mode 18.
   - It does NOT add the V5–V7 treatment by itself. The editor does the V7 ZOOM. **V5 + V6 are copied with `python3 runner/stack_paste.py <source frame> "L02 Archival (Claude)" [only frames…]`**:
     - It selects the editor's V5 paper texture (blend mode 17) and V6 adjustment layer (VR Chromatic Aberrations + Lens Distortion) that start at `<source frame>`, then runs Edit > Copy.
     - For each of Claude's stills, left to right, it checks V5/V6 are free, targets only V5+V6 with the playhead at the still's start, runs Edit > Paste, then trims both clips to the still's end (`scripts/64_stack_layers.jsx` modes: targets / source / target / trim).
     - Use the SHORTEST source pair (L2: 11058, 133 f), so a paste can't spill onto the editor's clips before it is trimmed.
     - Set the lecture and the source pair's length with env vars: `SEQ="HOC_MON01_L03_ROUGH-CUT_1.2" SRC_LEN=232 python3 runner/stack_paste.py 1596 "L03 Archival (Claude)"` (defaults are the L2 values).
     - Test one still first and compare a rendered frame with the editor's own stack. Hands off (menu automation).
   - Options: `label:7` sets the project item's colour label (Mango) before placing, so new picks stand out for the editor to check. `posY` per item moves the image down to show the head of portrait or square paintings.
   - Afterwards, render frames with `18_export_nest_frames.jsx` (name = the lecture sequence) and look at them. Prints with printed borders (e.g. Artvee 402189mt) need a bigger scale (148) to crop the border off.
   - **Portrait or square paintings crop the head off at fill size.** Move them down with Motion Position y > 0.5 (y = 0.5 + (scaled height − 2160)/2/2160 puts the image's top edge at the top of the frame). L2 values: Boulanger 0.93, Blondel *Numa* 0.95, Vanderlyn *Marius* 1.03, Montesquieu 0.85, Poussin *Hannibal* 0.71.
   - Browser downloads from Commons save with underscores for spaces (and `_` for quotation marks); match files to the plan by normalising names.
**Output:** `06_Archival/L02/wiki/*` plus `L02_art_picks.md`, and the stills on V4.
**Notes:**
- **Wikimedia rate-limits original-size downloads (HTTP 429)** after about 8 files in a row. `dl.py` now waits 15 s between files and backs off 60/120/300/600 s. Downloads take a while; run them in the background.
- Areas under 12 s can't give two images 6 s each. Flag them to the editor; don't drop to one image.
- The L2 background plates already use Maccari's *Cicero Denounces Catiline* on V2. Avoid that composition on V1, or flag it.

### Pick image moments from the transcript before the editor makes gaps (L3) — 2026-12-04
**Purpose:** For L3 the editor wanted Claude to find the moments first, with no disabled V1 areas yet. The editor then checks them, disables camera or opens space where a cut needs hiding, and the images follow.
**Inputs:** The lecture timeline (read-only dump of every track: overlays on V9–V13, V1 cuts) and the transcript (`config/lecture.json` → transcript). The same imagery rules as "Pull public-domain art" above; **all images go on V4**.
**Steps:**
1. Dump the timeline to JSON (one row per clip: track, start, end, disabled, name). Merge V9–V13 into overlay windows and drop the template sample at the end.
2. Parse the transcript into segments (frames = timecode at 24 fps nominal), and flag each segment that is more than 50% inside an overlay.
3. Read the on-camera segments and keep only those he can be *shown*: named places, events, ships, courts, ports, landscapes, scenes of a period. Skip abstract definitions, the welcome and the sign-off.
4. Turn each pick into a frame range, clipped to stay 12 f clear of overlays. List the V1 cuts each range would hide.
5. **Snap to the rhythm of his speech (editor's note, 2026-12-04).** Images don't need to match the topic exactly. They should come in on a pause between sentences or just before a word, and go out as he moves to the next thought. Short spaces are fine; don't drop them.
   - Render the dialogue track: `scripts/67_export_track_audio.jsx {from:0, to:<v1_end>, tracks:[1], out}` (whole lecture, about 4 min to render, 264 MB).
   - `python3 tools/art/speech_env.py <wav> <env.json>` gives the 20 ms RMS envelope and the pauses (below the 90th-percentile level − 24 dB, at least 0.18 s). L3: 841 pauses in 45.9 min.
   - In = the end of the best pause within −3/+1.5 s of the start, minus 2 f (the image lands just before he resumes). Out = the start of the best pause within −1.5/+3 s of the end, plus up to 6 f. Image changes: split into about 8 s pieces, each snapped to the best pause within ±2 s.
6. Save `tools/art/L<n>_moments.json` and the sheet `06_Archival/L<nn>/L<nn>_image_moments.md` for the editor to check BEFORE searching for images.
**Output:** L3: 26 moments, 9.9 min, 78 images, snapped to pauses (`06_Archival/L03/L03_image_moments.md`).
**Notes:** Then run the image search and placement steps of "Pull public-domain art" for the moments the editor approves, and the background-plate process for the L3 overlays.

### Rack-focus blurs on V14 at cut points (L2) — 2026-12-03
**Purpose:** Caleb's note: put the editor's rack-focus blur on a cut when the two images look similar, or when the cut back to camera has a pause before the professor starts talking. The blur peak hides the join.
**Inputs:** The editor's V14 clip "Adjustment Layer - Rack Focus": 95 f, Gaussian Blur (Legacy) Blurriness keys 0 → 70 → 0, source marker 44 f after its in point (the peak). The lecture audio: A1 is the CAMERA-NEST; inside it is `00_ASSETS/SOUND/HOC_MON01/Edited/LECTURE2_T1_Final.wav` (nest 0 = wav 11.720 s).
**Steps:**
1. List the V4 cuts (img→img and img→camera) with `scripts/62_track_occupancy.jsx`.
2. **Only image→image or image→professor cuts.** If the cut goes into or out of a text overlay, or a text card fades in while the blur is still up (within cut + 51 f; V12/V13 "Text - L2 nn"), skip it. The blur sits above the text and would smear it. Check every track at the cut and a few frames later.
3. Similar images: render both sides of each img→img cut (`18_export_nest_frames.jsx`) and judge them by eye (same subject, same kind of scene or same painter).
4. Pauses: `python3 tools/art/pauses.py a1.txt <wav> 11.720 <cut frame>...` prints the silence before each cut and how long after it speech starts (20 ms RMS windows; threshold = loudest-20 average − 22 dB, floor −45 dB). Blur when speech starts ≥ ~0.3 s after the cut, or the silence around the cut adds up to ≥ ~0.6 s.
5. Check that V14 is free: `python3 runner/blur_paste.py <source clip start> <cut>... --check` (prints `SKIP busy` lines; nothing printed = all free).
6. Hands off, then run `python3 runner/blur_paste.py <source clip start> <cut>...`. It selects the source V14 clip → Edit > Copy, then for each cut targets only V14 with the playhead at cut − 44 → Edit > Paste. Copy/paste keeps the effect and keys.
7. Verify: probe V14 (start = cut − 44, 95 f, keys intact) and render the frame on the cut (should be fully blurred) and one about 2 s later (should be sharp).
**Output:** V14 copies whose marker sits on each chosen cut.
**Notes:**
- `scripts/64_stack_layers.jsx` takes `tracks:[14]`; mode `free {frames, len}` is the read-only check.
- L2 cuts blurred (2026-12-03). Similar images: 16325, 16760, 18444, 44168, 45477, 51186. Pauses: 3294, 9715, 13011, 19435, 26352, 28785, 32218, 46403, 48237. Removed after the editor's text rule: 31084 (cuts into Text 20), 1986 (Text 02 in at +28 f), 27086 (Text 18 in at +21 f). The editor's own three were at 19106, 19270 and 20528.
- The editor's own image pairs at 01:09–08:52 are all clearly different scenes, so none were blurred.

### Background plate images: a different image under each overlay (L2) — 2026-12-03
**Purpose:** Give every `Background Plate - L# ##` nest its own background image that fits its quote, instead of the same Maccari *Cicero* on all of them. This answers Caleb's L1 note about repeated backgrounds. Editor's rule: **no portraits, only cityscapes and wide shots** (architecture, skylines, landscapes, sea or battle wides).
**Inputs:** The quote per overlay (`quotes/L2_quotes.csv` + `L2_card_text.json`); images in `06_Archival/L02/` (wiki/, artvee/, jon picks/); a plan file, `tools/art/bg_plan_L2.json`.
**How the plate works:** inside each plate nest, **V2 is the only image** (one still, nest frames 0–1829, Blend Mode 18, Motion Scale = fill × 1.08). V1 and V3 are disabled. V4–V10 (black solids at 62.5%/75%, "CHANGE SETTINGS HERE", the stock texture, adjustment layers, the 20% texture) turn it into the dark plate look. The zoom is on the plate clip in the lecture timeline, so it doesn't change. So only V2 is swapped.
**Steps:**
1. Make the plan: one row per overlay, `[overlay, relative file, reason, {optional "scale", "pos"}]`. Never put the same image on two overlays in a row; use each image at most twice. Skip images that sit on V4 within a minute or two of the overlay.
2. Dry run: `python3 tools/art/bg_swap.py tools/art/bg_plan_L2.json --dry`.
3. Do one nest first (`… bg_swap.py <plan> 02`) and render the nest and the lecture frame under the text.
4. Run the rest. `scripts/65_swap_plate_image.jsx` imports into the bin `L2 BG Plates (Claude)` (Mango label), removes the V2 timeline clip (the project item stays), places the new still over the same range, copies the blend mode and sets the scale. It refuses non-plate nests and reports if any other track changed.
5. Render every plate nest (`18_export_nest_frames.jsx`, name = the nest, frame 900), auto-contrast them into one sheet, and look for borders or captions at the edges. Fix with a `scale` override in the plan and re-run that overlay only. Then render a few lecture frames under the text to check it's still legible.
**Output:** Each plate nest shows its own image. The plan with a reason per overlay is in `tools/art/bg_plan_L2.json`.
**Notes:**
- The plate look crushes mid-tones. Paintings with strong light/dark shapes (skylines, columns, bright sky, engravings) read best. Warm mid-brown scenes (e.g. 401567mt on L2 27) go very dark.
- Engravings and scans with white borders need a larger scale: Locatelli *Forum* on L2 22 needed 150.
- Pick from both lectures' folders: the plan's `root` can be `06_Archival/` with files as `L03/wiki/...` or `L02/wiki/...` (L3 did this).
- **Flat-plate check:** on the auto-contrast sheet, a plate that reads as near-plain grey will look plain black under the text. Swap it for an engraving or a skyline with bright sky (L3: Duvieux, Vernet *Dieppe* and the Canaletto *Terrace* all went flat).
- The overlays had been retimed since the quote sheet, but the nest numbers still follow the timeline order. Map them with `50_overlay_sources.jsx {"tracks":[9]}` (V10 = plate).
- New Wikimedia downloads for this: Lorrain *Campo Vaccino* (Louvre), Cole *Pastoral State*, Panini *Ancient Rome* (Met), Piranesi *Piazza del Campidoglio* (Rijksmuseum), Turner *Snow Storm: Hannibal Crossing the Alps*. They were fetched as 3840 px thumbnails through the API, because originals return 429.

### Music bed: loop the editor's song through the whole lecture, blending heads and tails — 2026-12-03
**Purpose:** The editor drops one song on an audio track (L2: A5, `04_MX/2026-12-03 15-18-09.mov`, 7:25, Volume Level 0.0146) and wants it to run under the whole lecture, with each repeat's start blended into the previous one's tail. Audio only.
**Inputs:** The song file; the frame where the editor's clip starts (L2: 430); where the bed should stop (L2: 51775, where the end-tag music on A4 begins).
**Steps:**
1. Measure the song. Decode it (`afconvert -f WAVE -d LEF32@48000 <song> out.wav`) and find the first sound and where the tail starts to fall, using 0.1–0.25 s RMS windows. L2 song: silent until 4.365 s, full level until 427.3 s, silent by 434.7 s.
2. Build the bed as ONE file: `python3 tools/audio/loop_bed.py <song> <04_MX/…_LOOP_L0#.wav> <length s> --start 4.365 --join 427.0`. Length = (end frame − clip start frame) × 1001/24000.
   - Each new copy's music starts at the old copy's `--join`.
   - Old tail: equal-power fade over 4 s. New start: 1 s fade-in. End: 3 s fade-out.
   - Bed time 0 = song time 0, so it lines up with the editor's clip.
3. Place it: `scripts/68_place_music_bed.jsx {seq, track:5, replaceAt:430, end:<bed end frame>, file, bin:"Music (Claude)", label:7}`. It removes the editor's timeline clip (the project item stays), places the WAV at the same frame, copies the Volume Level, and reports whether any video clip count changed.
   - Other clips may share the track (e.g. the end tag) as long as none overlaps `replaceAt`–`end`. The check runs before anything is removed. If the editor's clip is already gone, pass `level` (the L3 bed uses 0.0132).
   - An earlier import of the same WAV is reused, so there are no duplicate project items. A rebuilt bed gets a new file name (`_v2`) rather than overwriting a file Premiere already has.
   - **Crossfade into the end tag (L3, the editor's request):** the bed must sit on a different track from the end tag. Read the end tag's Level keys (`scripts/helpers/akeys.jsx {track,a,b}`). Run the bed to the end of the end tag's fade-in and set `--end-fade` to the length of that fade-in. L3: end tag keys 65500 → 66071, so the bed runs 343–66071 with `--end-fade 23.815`.
4. Verify by rendering the track's audio: `scripts/67_export_track_audio.jsx {from, to, tracks:[5], out}` (mutes the other tracks, Wave48mono16, restores mutes and in/out).
   - The head must start at the same frame as the editor's clip (L2: 536).
   - Each join must stay at normal level with no dip.
   - The end must fade to silence at the end frame.
**Output:** `04_MX/<song>_LOOP_L02.wav` (48 kHz stereo float, 35:42) on A5, 430–51775. Joins at bed 7:03, 14:05, 21:08, 28:10 and 35:13.
**Notes:**
- **Don't loop by copy/pasting the clip and crossfading in Premiere.** The song is a .mov (it has a video stream). For its audio clip, ExtendScript's `start`/`inPoint`/`outPoint` don't match what plays. Setting `start` didn't trim the head, the reported in/out contradicted the duration, and a render showed the old tail running about 3 s past the clip's reported end. Rendering one file is exact and audio-only.
- `exportAsMediaDirect` returns "No Error" but writes nothing while Premiere is still indexing a newly imported file. Retry after a few seconds.
- In zsh, `set -- $r` doesn't split words; write each export call out in full.
- **L1 (2026-12-08): the editor's song was 7 copies on A3** ("strong but fragile.mov", 731–55266, level 0.0347, no keys). Their clip list is saved in `inspection/L1_A3_editor_music_clips_before_loop.txt`. Remove the extra copies first with `scripts/81_remove_audio_range.jsx {seq, track:3, from:10980, to:55266, name:"strong but fragile"}` (timeline only), then run `68` with `replaceAt:731`. Song: first sound 4.4 s, downbeat every 4.82 s, intro = 4 beats before the first hit (23.8 s), last hit 422.2 s, silent by 436.7 s. `--start 4.4 --join 426.95` keeps each copy on the previous copy's beat grid. `--end-fade 14.89` fades it out under the end-tag theme (A2 from 54909). Bed `04_MX/strong but fragile_LOOP_L01.wav`; joins at timeline 10968, 21099, 31230, 41361, 51492. Each repeat has a soft half-second, the song's own start from silence.
- When checking joins, the join's bed time is `k × period + start` (copy start + `--start`), not `k × period`.

### Cut images on music hits (L3) — 2026-12-07
**Purpose:** The editor wants some V4 image cuts, not all, to land on a hit in the music bed, especially a hit that cuts through the dialogue. This pass suggests moves; nothing changes until the editor picks which ones.
**Inputs:** The bed WAV and its clip start frame (L3: `04_MX/2026-12-07 12-30-27_LOOP_L03_v2.wav` at 343); the song itself, for phrase structure; a V4 clip list; V1 cut list; `L3_segs.json` / `L3_env.json` for the words and pauses at each cut.
**Steps:**
1. Hits: `python3 tools/audio/hits.py <audio> <clip start frame> --json hits.json`. It decodes to 8 kHz mono and uses 10 ms windows. A hit rises ≥6 dB over the previous 60–300 ms, is the loudest point within ±120 ms, and is at or above the 4 s median. Strength = rise + level over the median. Keep strength ≥20 (the downbeats).
2. Phrase downbeats: run `hits.py` on the song too and score each hit's "lift" (level of the next 4.8 s minus the previous 4.8 s). Lift ≥2.5 dB marks a phrase start. In the bed, song time = bed time mod the copy period (420.98 s for L3).
3. Cut points: list V4 clips (`scripts/helpers/v4all.jsx`). Image→image cuts can move freely. Camera→image starts and image→camera ends only move if they don't uncover a V1 jump cut (`scripts/helpers/v1all.jsx`): drop any edge that sits on a V1 cut and would be moved off it.
4. Suggest cuts within ±12 frames of a downbeat that aren't already on one (±1). Prefer phrase downbeats, then the smallest move. Give the word under the cut now and after the move, and whether it's in a pause.
   - **Camera-cut rule, corrected (L1):** an image END on a V1 cut may move LATER (the image covers the cut), and a START on a V1 cut may move EARLIER. Only the opposite moves uncover a jump cut.
   - Skip edges that also end or start a lower third, a ZOOM on V10/V11, an overlay or a rack focus (L1 1294). Skip cuts hidden under an overlay.
5. The editor picks which to apply. Then `scripts/71_move_cut.jsx {seq, moves:[{at, d, kind:"cut"|"start"|"end", note}], tracks:[4,5,6,7], marker:true}` (run it first with `dryRun:true`) moves the shared edge on V4–V7 together. It shortens first, then lengthens, and edits no keyframes. It adds a green sequence marker at each new edge ("Music hit: cut +4") so the editor can review them. A track with no edge there (e.g. one paper layer spanning two images) is skipped.
   - For a `start` moved earlier, first check that nothing on V4–V7 ends just before it.
   - Verify by rendering a frame on each side of a moved cut.
**Notes:**
- The L3 song is one even groove: a downbeat every ~4.8 s (115 frames) and a phrase every ~19.2 s, with no standalone crashes. On a bed like this, "hits" means downbeats; only about 1 in 13 cuts sits close enough to one to be worth moving.
- 0.45 s for a 7-minute song; the 45-minute bed is still only seconds (pure python, `array` only, no numpy on this Mac).

### Background plate images per overlay on L1 (shared plate nests) — 2026-12-08
**Purpose:** The same as the L2 entry above, but L1's 13 plate nests ("Background Plate- L1 n") were each shared by 2–4 overlays, so swapping V2 inside one nest would change several overlays at once. Each overlay therefore gets its OWN plate nest ("Background Plate - L1 F07"), with a quote-matched image. The editor's 01, 02 and S01 and the template keep the old plates; the old nests are not touched.
**Rules:** Roman/Carthaginian subjects only (L1); no portraits; wide shots, engravings or strong-contrast paintings; at most 2 uses per image, never on neighbouring overlays; nothing that sits on V4 near the overlay. Piranesi's Vedute (Rijksmuseum scans on Commons, 5000–7600 px) read best under the plate look. The Cichorius Trajan's Column plates looked flat and kept their page edges, so they were rejected.
**Inputs:** `tools/art/bg_plan_L1.json`: rows `[id, file under 06_Archival/, reason, {crop, cx, cy}]`. `crop` is the fraction of the image kept (centre `cx`, `cy`) to cut the paper margins and captions off prints. F02 is two overlays: `F02a` and `F02b`.
**Steps:**
1. Preview the plan offline: a contact sheet of each crop (PIL, in the session scratchpad). Fix crops until no margins or captions show.
2. `python3 tools/art/bg_l1.py --dry` lists the groups (the contiguous V11 pieces under each text nest), scale, pos and zoom.
3. Run one overlay first (`bg_l1.py F01`, hands off), render it, then the rest in batches of 4–8. Per group:
   - `83_plate_nest_for_overlay.jsx {src, name}`: clones the plate nest, clears its In/Out, removes the disabled leftovers, extends every base layer to 6000 f, and makes the internal V10 Transform zoom static at 100.
   - `65_swap_plate_image.jsx`: V2 → the plan image. Scale = fill × max(1.08, 1/crop), and Position is moved so the crop centre lands mid-frame (clamped so no edge shows).
   - Replace With Clip > From Bin on each V11 piece (`08` + menu).
   - `78 {span, zFrom, zTo:112, firstStart}`: the visible zoom is keyed on the pieces at the template's speed (25/1399 per frame), from min(135, 112 + rate × length) down to 112.
4. Verify: render one mid-text frame per overlay and cut−1/cut for every middle cut (one `18` call, 70 frames). Seams should be ≤1.5; anything higher, dump the keys with `54`.
5. Scan every new plate piece's Motion Scale (IN 200→100, hold, OUT →175) and save (`77`).
**Gotchas (L1, 2026-12-08):**
- **Replace With Clip keeps odd in points.** F01's two pieces both came back at in 1460 (even with no In mark on the nest), while the others came back at 0. The keys stay at their timeline frames either way. Don't slip the in point back (the keys move with it). Instead, make the nest long (83 extends to 6000): the plate is a still, so any in point shows the same picture, and the timeline Transform carries the zoom.
- The old L1 plates had leftover DISABLED clips past 1829 (V7, V9, V12). Extending base layers over them overlapped and made Premiere glitch on L1 3, so 83 removes them from the copy first.
- Never let a timeline Transform go below 100 on a plate piece: the nest frame's edge shows. With the internal zoom static, Transform = the visible zoom, so 112 is the floor.
- F08's second piece came out with a stray Transform and was missing its Motion hold key (100 at 25330), so it popped at the cut (seam 10.2). The key was put back and the seam is now 0.86. Always run the seam check.
**Output:** 24 nests `Background Plate - L1 F01 … F24` (bin `L01 BG Plates (Claude)` for the stills); 23 seams 0.35–1.49 plus F08 fixed to 0.86.

### Image attributions doc for the copyright directory — 2026-12-07
**Purpose:** List every archival image in a lecture's edit with the page that shows it is in the public domain, for the editor to paste into the copyright directory.
**Inputs:** The saved .prproj, and the live V4 list if the project isn't saved; the archival folders; Wikimedia API; Artvee search.
**Steps:**
1. Images on timelines without opening Premiere: `gunzip -c <project>.prproj > p.xml`, then `python3 tools/art/prproj_images.py p.xml imgs.json`. This follows each VideoClipTrackItem → SubClip → Clip → Source → Media → file path for every sequence and track, so it includes the quote-card background plates inside the nests.
2. Sort the files into groups:
   - On the main timeline: the archival stills.
   - In the "Background Plate" nests only: the quote-card backgrounds.
   - The series template stack (Look and Learn, Smithsonian NMAH, MET ap61.262, Adobe Stock, textures). These come from HOC_AFT01 and belong to that course's entries.
   - Leave out paper textures, logos and Adobe Stock, which are licensed.
3. Wikimedia: query `File:<name>` in batches (imageinfo url|extmetadata) for the description page and LicenseShortName. If a name doesn't match, try:
   - NFC-normalising the name. macOS filenames are decomposed (é), and the API wants composed.
   - Stripping our `_crop16x9`, `-gigapixel01-wonder 3.5-2x` or `.tiff.jpg` suffixes.
   - The original extension (.tiff).
   - A search, as a last resort.
4. Artvee: the file name is the Artvee ID (`536016ld.jpg`). `curl -A "ArtResearchBot/1.0 (public-domain image research)" "https://artvee.com/main/?s=<id>"` returns the item page `https://artvee.com/dl/<slug>/`. Wait 1 s between requests and never use the editor's login.
5. Write `10_Credits/HOC_MON01_L0x_…_image_attributions.md` (one entry per file: name, link, licence) and a `.csv` for spreadsheets.
**Notes:** On 2026-12-07 the L03 project on disk was last saved Dec 4, so the L03 main timeline came from the live V4 list (`v4all.jsx`). L2+L3: 201 files resolved, all public domain or CC0. In this batch Artvee search worked with a plain curl (no 403).

### Apply a client notes pass to overlays and images, unattended (L2, Caleb, 2026-12-08)
**Purpose:** Work through the client's timecoded notes (Frame.io text export) overnight: images, overlay timing, backgrounds. Skip V1/editorial/audio notes and report them.
**Inputs:** The notes `.txt` in `03_VFX/Text Overlays/Notes/` (frame = ((h*3600+m*60+s)*24+ff)); the lecture project open; Topaz Gigapixel (GUI); the L2 transcript; the lecture wav (`00_ASSETS/SOUND/HOC_MON01/Edited/LECTURE2_T1_Final.wav`, nest 0 = 11.720 s).
**Steps:**
1. **Duplicate the sequence first** (`76`) and point `config/lecture_L<n>.json` at the copy. Nests are shared with the old sequence, so nest edits show in both.
2. **Triage** every note: image / overlay timing / background / text / V1-editorial (skip) / design question (report).
3. **Replace a still in place:** `scripts/85_swap_still.jsx {seq, track:4, bin, label:7, items:[{start, file, scale, pos}]}` (dry run first). Scale for fill = max(3840/w, 2160/h) × 108.
4. **New still in a free range:** `63_place_stills.jsx` (refuses overlaps), then hands-off `SEQ=<seq> SRC_LEN=<len> python3 runner/stack_paste.py <source V5/V6 pair start> "<bin>" <starts…>` for the paper/adjustment pair. To split an image range: shorten the V4 still's end (stills have no media limit) and place the second still; the V5/V6/V7 above can keep spanning both.
5. **Close-ups and reframes:** `89_set_still_motion.jsx {seq, items:[{start, scale, pos}]}`. Position to centre image fraction f: `0.5 + (0.5 − f) × scaledSize / frameSize`; keep the edges off-screen.
6. **Start an image earlier:** set `start` earlier on V4/V5/V6/V7 (stills slide harmlessly). Then check every track at the old cut. On L2 41335, the previous overlay's V9 text-scaling layer ended there and zoomed the new image for 43 frames. Snap its tail to the new cut with `79` (track 8, kind "tail").
7. **Low-res images → Topaz Gigapixel (Wonder 3.5):** the CLI needs an enterprise licence, so drive the GUI with the scratch `topaz.sh <file> 2x|4x`. Copy the file to a plain ASCII name first (commas and accents give "Invalid output path"). Close any Export dialog before clicking the scale. Quit Topaz if a broken file is stuck in its list (it shows "Not a PNG file" when a download was empty). Output: `<name>-gigapixel01-wonder 3.5-<N>x.jpeg` next to the original.
8. **Lower thirds from another lecture:** `app.project.importSequences(<other .prproj>, [<Sequence ObjectUID from the gunzipped XML>])`, then `88_place_nest_clip.jsx {seq, nest, track:8, start, end}` (V8 was locked: the script unlocks and relocks it). The L3 has only in-animation keys, so trimming its end is safe. Move the image so the name sits clear of the face.
   - **New person, no lower third yet (L2 Harrington, 2026-12-09):** `76_duplicate_sequence.jsx {src:"Lower Third Left - monte", name:"Lower Third Left - <Name>"}` (the copy's graphics are independent; check the original still renders unchanged). Only V5 is live; it holds two text layers (name, dates). `28_prepare_card.jsx {nest, layer:"V5", frame:200, isolate:false}`, find the monitor with `quotes/find_monitor.py`, then `runner/paste_text.sh` on the name (frame px ≈ 850,1720) and on the dates (≈ 600,1845). Render on black to check (white text is invisible on the alpha PNG). Long names with a J/g descender touch the dates line slightly.
9. **Overlay transition earlier/later** (Caleb's "rack", "transition", "fade"): `86_shift_overlay_edge.jsx {seq, S, part:"in"|"out", d, v9End?, noMove?, dryRun}`.
   - **in:** the head pieces' start moves (content slides) and V9 is slipped.
   - **out:** the tail pieces are slipped and their end moves; V9 is slipped.
   - No keyframe is edited.
   - Pick d from the audio: the scratch `speech.py a1.txt <wav> lo:hi` lists silences, using the A1 clip list from the lecture. Start an out in his pause after the last read word. Put the V9 in-blur (S+65) where the note asks.
   - If V9 ends on a camera cut before the shifted out finishes, pass `v9End` = the next camera/image cut.
   - **"Rack focus, no movement":** `noMove:true` with d = 0 sets the out Scale keys to the hold value (100 / V9 105). Only values change; times and easing don't.
   - **Then re-key the plate zoom with `91_fix_bg_zoom.jsx {firsts:[first plate piece start]}`, not 14** (see Notes). Check with `15` = 0.0000.
10. **Card change inside a text nest earlier:**
    - Moving keys or clips inside the nest fails when the nest frames show twice (the head piece ends at nest 392 and the tail starts at nest 251).
    - Instead, on the lecture timeline: `48_razor_slip.jsx {tracks:[11,12], at:Y, slipIn:<natural in>}` at Y in the incoming card's hold, then `90_slip_piece.jsx {tracks:[11,12], start, end:Y, k}`. The left piece now plays k frames earlier.
    - **Check that the LEFT piece's last frames still show the card.** On L2 21b, nest frames past about 500 were blank, so the seam had to move back from 34100 to 34040 (scratch `reseam.jsx`).
    - Render both seams: the mean difference must be about 1 (grain).
11. **Backgrounds "too blue, more golden":** `92_plate_temperature.jsx {t:50}` sets Lumetri Temperature on the V8 adjustment inside every plate nest. 0 = old look, 70 = brown.
12. **"Opacity stutter" notes:** render the fade every 3 frames and measure the text area's mean and 99.5th percentile. If both rise steadily, the stutter is playback/bitrate, not the edit (L2 07/09/12, 2026-12-08).
13. **Bins:** `87_tidy_root_bins.jsx {plan:[{to, names}], dryRun}` moves loose root items into bins (move only; when two bins share a name, the fuller one is used). Keep the printed log as the undo list (`inspection/L2_bin_tidy_log.txt`).
14. Save with `77` after each batch. Write the morning report (`inspection/L<n>_caleb_notes_report.md`): every note, what was done, the timecode to check, and what was skipped and why.
**Output:** The notes applied in the duplicated sequence, and the report in `inspection/`.
**Notes:**
- **14 re-run trap:** on L2 plates the zoom Transform sits BELOW the Lumetri (components 3/4), and 14 only looks at components[2]. It ADDED a second keyed Transform and doubled the zoom on 6 overlays. `91` sets the extra one to a static 100 and re-keys the original. 15 reads the LAST Transform, so it can report 0 while a double zoom exists: look at the effect list (`fxlist`).
- The transcript offset to the sequence is not constant. Confirm with pauses in the audio before trusting it (L2 27: the +250 reading matched the note).
- Wikimedia 429s: wait and retry with backoff. A failed download can leave a 0-byte file, so check the size before using it.
- ExtendScript misparses nested `a ? b : c ? d : e` without parentheses.

### Build a list overlay from an existing overlay (L2 044 "two causes", 2026-12-09)
**Purpose:** Put a spoken list (not a book quote) on screen in the house overlay style, items revealing as he says them. First list built: L2 19136–19878, "Two Causes of Rome's Ruin / 1. … / 2. …".
**Inputs:** An existing single-card overlay on the same lecture whose length is close to what the list needs (L2 09, 742 f); word times for the heading and each item (transcript segment lengths matched to pauses from `speech.py`).
**Steps:**
1. **Timing:** text start S = (time he starts item 1) − 176 (text is sharp at S+176). Put S so the V9 text-scaling clip can start on a camera cut, and so the V9 end (= text end + 51) lands on a cut. Offset = S − source overlay's S.
2. **Clone the text nest:** `19_clone_nest.jsx {src:"Text - L2 09", name:"Text - L2 List 1", binPath:["TEXT OVERLAYS","TEXT"], back:<seq>}`. The plate nest can be shared with the source overlay.
3. **Copy the whole stack (hands off):** `95_select_stack_range.jsx {from, to, offset, first:8, last:12}` (refuses an occupied target), then `menu.sh Window Timelines <seq>`, `Edit Copy`, `Edit Paste`. Keys come along exactly.
4. **Swap the text pieces:** for each V12/V13 piece, `08_select_for_replace.jsx {track, startFrame, itemName}` + `menu.sh Clip "Replace With Clip" "From Bin"`. **Gotcha:** on L2 every replaced piece came back with in point 1019 (not 0, not its old in). Clip keys stay at the same timeline frames, so don't slip; design the nests around nest frames 1019+ instead.
5. **Trim V9's head to the cut** if it starts mid-shot: `94_trim_clip_head.jsx {track:9, start, newStart, fixIn:true}` (keys stay put; check with `54`).
6. **Nest layout** (piece 1 shows nest 1019 + (t − piece start), piece 2 the same from its own start):
   - V6 = heading + item 1 (extend to 1500 with `46`), V8 attribution disabled (`33`), V4 disabled (its mask is an outgoing wipe; pasted text shows grey/clipped).
   - V5 (the template's incoming card: fade + blur + mask wipe, 104 f) = item 2. Move the whole clip with `93_move_nest_clip.jsx {nest, layer:"V5", start, to, enable:true}` so the reveal ends where it must (piece 1: ending at the piece's last nest frame, 1318).
   - A **twin nest** (`List 1b`, clone after the texts are pasted) for the next piece, with V5 moved so it is already fully on at 1019 (start 716). Replace that piece with the twin. The V5 out (1292+) falls inside the overlay's own out blur, where it doesn't show.
7. **Text:** hands-off paste (`28` isolate → `find_monitor` → `paste_text.sh` → `30_unhide {nest, layers:[…]}`). Lines measured on the alpha render; pitch 118 px. Bottom line's top on row 1052: `29_shift_text {nest, layer, dy, at}` (V6 −118, V5 +118 for three lines).
8. **Under the list:** disable (never delete) stills V4–V7 and racks V14 it covers (`49`), re-enable the camera on V1 if it was disabled under them. Re-key the plate zoom (`91 {firsts:[plate start]}`, `15` = 0.0000).
9. Render in / reveal / seam / out; seam mean difference ≈ 1. Save (`77`).
**Output:** A list overlay with its own `Text - L# List n` (+ `n b`) nests.
**Notes:** item reveal lands at the seam between pieces (L2: 19331–19435, just before "The second cause"). For 3+ items, add more pieces/twins, one reveal per seam, or use V4/V7 only after checking their masks.

## Changelog

- 2026-12-08 — L1 1:21:03: Steen replaced by Gérôme *Pollice Verso* (1872; scale 172, posY 0.63 so the Vestals' thumbs-down clear the editor's V7 ZOOM). The editor's rule: L1 art should be Roman/Carthaginian even when he speaks abstractly. The Steen stays in the bin.
- 2026-12-08 — L1 1:21:03: Jan Steen *Beware of Luxury* (Vienna, GAP) at 1947–2045, on "a feverish city… freedom that cannot be distinguished from license"; the editor's feast still now ends at 1947. Feuerbach *Symposium* was rejected (nudity, and a 2:1 crop loses the revellers).
- 2026-12-08 — L1 F05+F06 merged into one overlay ('Text - L1 F05-06', 18072–21469) from the editor's long template; new `long5` card layout in `rebuild_overlay.py`. Plate zoom re-keyed (78) on F05-06 and F16 after the editor changed L1 3's zoom. Logged the QE addTransition ripple disaster and the scratch tail-selection bug (fixed).
- 2026-12-08 — L1: Transform Position reset to 1920×1080 on 45 text-scaling adjustment layers (black bar at the bottom of the frame). The sample's own layer still has the offset.
- 2026-12-08 — L1 0:54: second still added (David *Death of Socrates*, 1294–1508) next to the editor's single still; V5/V6 extended, V1 disabled under it.
- 2026-12-08 — New process: snap the text-scaling adjustment layer to the nearest cut (editor's F16 rule). New `scripts/79_v10_edges.jsx`. L1: 37 edges moved, all 658 keys unchanged; F22 end / F23 start have no cut and were left for the editor.
- 2026-12-08 — L1 background pops fixed: 22 of 24 fresh overlays jumped in the plate's built-in zoom at the shrink cut (2–18 %). New `scripts/78_bg_continue.jsx` compensates on the later plate piece only (shared nests and the sample untouched). All 24 seams rendered seamless. Added as build step 4.
- 2026-12-08 — L1 Caleb 099: two stills (Trajan's Column plate XI, Lancret *Picnic after the Hunt*) over the mid-word cut at 27:21:07. Added the book-plate crop gotcha to the image pass.
- 2026-12-07 — L1 fresh build done: 24 overlays (46 cards) in ROUGH-CUT_1.2, 155 old clips removed, all verified by renders. Hold pieces for long cards; per-overlay project save.
- 2026-12-07 — Added `runner/build_fresh.py` (spec / clear / build) for the unattended L1 fresh build. `rebuild_overlay.py --dry` now checks the card layout too, with a new guard for an early first card change.
- 2026-12-01 — Created file.
- 2026-12-01 — Added the inspect-timeline process, the add-overlay process and the stack rules.
- 2026-12-01 — Installed the Claude Script Runner panel. Claude now runs the scripts directly. First run of 02 created `Text - L2 02` and `Background Plate - L2 02`.
- 2026-12-01 — Replaced the copy/paste method with the fully scripted `04_build_stack.jsx`. Built overlay L2 02 at frame 1858 and verified it.
- 2026-12-01 — Scripted build abandoned because masks and easing can't be scripted. Switched to the hands-off copy/paste + Replace With Clip method using macOS menu automation (`runner/menu.sh`, `runner/make_overlay.sh`). Rebuilt L2 02 this way; all keyframes match. The template BG now uses Lumetri Color instead of Colorista V.
- 2026-12-01 — Built all 29 L2 overlays: hold retiming by cut-and-move (keeps easing), BG zoom moved onto the clip, long-overlay method for L2 21. Quote sheet and on-screen text matched to the book. Set up the cards in all 32 text nests, with the masks aligned to the cross-fades; L2 19, 24 and 27 rebuilt with their grow cuts clear of the fades. The hands-off paste is next and needs Screen Recording permission.
- 2026-12-01 — Hands-off paste built and run: all 41 L2 quote cards have the book text and are placed on the center rule. Verified with rendered contact sheets. Lecture 2 overlays complete apart from the user's creative fine-tuning.
- 2026-12-02 — Fixed warping backgrounds: Uniform Scale was off on 19 BG pieces of the overlays rebuilt from reused nests. All 65 BG pieces are now uniform; `14_bg_zoom.jsx` now always sets it.
- 2026-12-02 — BG zoom now runs at constant template speed for each overlay's whole duration (no hold at 100); long overlays start more zoomed in so they end at 100%. All 29 re-keyed, deviation 0.0000.
- 2026-12-02 — Final line-break rule (fill + proper last line), derived from the user's L2 03 and L2 18 cards; only #10 splits. Sample overlays L2 01/04/07/10/18 checked with the user.
- 2026-12-02 — All L2 cards re-pasted with the final line-break rule. The user's own L2 03 and L2 18 were left as they made them. 41 cards pasted. 1 overflow (L2 11) was handled automatically by re-breaking that card at 2600 est px; the paste loop now does this by itself. All 5 nest hand-offs (L2 19 at 29628; L2 21 at 33293, 33793, 34793, 35110) match exactly when compared on text-only nest renders. (Comparing full lecture frames gives false alarms: the background and header get read as text.) Review sheets: `inspection/frames/review_1..4.png`.
- 2026-12-02 — Applied the user's review: L2 13 holds longer (reading time); L2 18 dropped one line (tall-card rule); L2 23 nudged down. L2 13–17 rebuilt (L2 14 had been hit by a refused-paste bug, now guarded). Line breaker updated with the comma rule from the user's L2 04 and now matches all 3 hand-made cards.
- 2026-12-02 — User approved Lecture 2. Closed all nest tabs; only the rough cut timeline is open (`39_close_other_sequences.jsx`).
- 2026-12-02 — Copied the project to the TARS share (03_VFX/Text Overlays) for other editors; listed what still has to be made portable.
- 2026-12-02 — Made the toolkit portable: "set up" keyword + per-project runner panel with a local queue, automatic lecture detection (config/lecture.json), template profile file, generic specials (split nests, long overlays), README for editors. Lecture 2 plan regenerated identically from the generic code.
- 2026-12-02 — Added `quotes/extract_book.sh` (reusable PDFKit book-text extraction with page markers). Used for The Spirit of Laws (L3).
- 2026-12-02 — L3 started: transcript saved to transcripts/, config/lecture.json regenerated for HOC_MON01_L03_ROUGH-CUT_1.2 (L2 config kept as config/lecture_L2.json). 40 quotes -> 27 overlays (quotes/L3_quote_list.json, L3_quotes.csv, L3_screen_text.md). Spirit of the Laws quotes are marked ⚠ unverified: he reads the Cambridge (Cohler/Miller/Stone) translation and only its free preview is available; the full PDF in books/ is Nugent's translation, which words everything differently. plan_text.py strips the ⚠ marker.
- 2026-12-02 — L3 11 (+666 f) fits without the long-overlay method by cutting the hold at +420 instead of +700 (max grow = 1146 − cut) and using a split nest (L3 11b), like L2 19. Same for L3 13. **build_all.sh now passes each overlay's cut from quotes/L<n>_cuts.json** to make_overlay.sh (before, cuts had to be passed by hand).
- 2026-12-02 — Gotcha: Premiere can have two projects open; scripts act on the ACTIVE one. Check `41_count_sequences.jsx` right before a build, not only at the start of the session (L3 build held because the L2 project had become active).
- 2026-12-02 — L3 built: 27 overlays (L3 01–27) built and verified; split nests L3 11b / 13b made with the new `runner/split_nest.sh "<overlay>"` (clone text nest + Replace With Clip on the pieces after the seam + verify). Cards set up (34) in 29 nests, 42 cards pasted hands-off, middle card finished (35), seam hand-offs MATCH.
- 2026-12-02 — Known harmless verify DIFF: a shrink near the maximum (L3 10, −852 f; L2 06 before it) removes the template's 2nd Fast Blur key (blur is 0 at both keys). build_all stops on it; resume with the next overlay number.
- 2026-12-02 — **Program Monitor is now found automatically**: `paste_all.py` calls `quotes/find_monitor.py` at the start of each run (fixed: it finds the video by its black left/right margins because the card text breaks rows, and it uses the MAIN display's size in points; with two monitors the Finder desktop bounds were twice too wide). The L3 workspace had the monitor 214 pt left of L2's.
- 2026-12-02 — Paste fixes: `28_prepare_card.jsx` now also hides the attribution (V8) while a card is isolated, and `paste_all.py` measures lines down to 85% of the frame. A tall unplaced 7-line card overlapped the attribution / ran below the old 66% limit, was miscounted, and the re-break retry pasted narrower breaks (L3 18 card 1; fixed by re-running).
- 2026-12-02 — **Attribution title (V8) can't be retyped by blind keystrokes**: Premiere's text editor ignores ⌘↑/⇧⌘↓, and ⌘A-then-← didn't put the caret at the start either; both attempts inserted the title inside the old one (L3 05 garbled). `runner/paste_attribution.py` is kept but NOT reliable. Method instead: the editor fixes ONE nest's attribution by hand, then that V8 clip is copied over the V8 clip of the other nests (Edit > Copy / Paste, overwrite at frame 0).
- 2026-12-02 — **Attribution style changed (user):** no quotation marks around the book title, title in italics (gold small caps kept). The editor fixed `Text - L3 05` by hand; `python3 runner/copy_layer.py "Text - L3 05" V8 <target nests…>` (new `scripts/42_nest_layer_copy.jsx`: select source layer → Edit > Copy; target only that track at frame 0 → Edit > Paste overwrites) copied it to L3 06–27, 11b, 13b, each checked by render (same extents and gold share). Considerations nests (L3 01–04) need one hand-fixed nest as the source too. For future lectures: fix the attribution once in the FIRST nest of each book, then copy it.
- 2026-12-02 — L3 tidied: all nest tabs closed (39), L3 timeline left open. Deleted all 54 sequence markers on HOC_MON01_L03_ROUGH-CUT_1.2 at the user's request with new `scripts/43_sequence_markers.jsx` (`{seq}` lists, `{seq, del:true}` deletes; clip markers untouched).
- 2026-12-02 — New process **"Find each quote's source and check the wording"**: `quotes/sources.py` (`cues` / `fetch` / `match`) rates every quote ✅ exact / 🔶 close / ⚠ unverified against all of `Books/text/`, and downloads public-domain texts. `quotes/lecture.py` now honours `LECTURE_CONFIG=<config file>` to run planners for another lecture. Tested on L2 (35 ✅ 2 🔶) and L3 (Considerations ✅, Nugent Spirit of Laws 🔶/⚠ as expected).
- 2026-12-03 — L2 marker fixes (editor retimed overlays to camera cuts): BG zoom re-keyed on L2 02/06/09/12/15/21/25/28/29 (deviations 0.9–3.1% → 0.0000; all other L2 overlays checked, L2 03 off 0.05% unmarked, left). L2 21 "text pop" fixed (roll seam + razor/slip of the `21d` hold piece). New scripts 44 (marker detail), 45 (roll seam), 46 (extend nest layer), 47 (clear tail keys), 48 (razor + slip). New process "Fix overlays after the editor retimes them".
- 2026-12-03 — Prepared the toolkit for a fresh computer / new editor: added "Start here" (checklist + key lessons) at the top; refreshed stale notes (monitor auto-detect, attribution style, template frame from config, portability status); `41_count_sequences.jsx` now prints the open project, active sequence and text nests per lecture (was L2-only); new CLAUDE.md keywords "find sources" and "fix the markers". Synced to TARS.
- 2026-12-03 — L1 client review (Caleb): text-overlay notes triaged (`quotes/L1_review_notes.md`); 14 V15 rack layers disabled; all 34 L1 quote cards re-worded to the book, quotes removed, re-broken at the house width with the new client line-break rule (no weak line ends, now the rule for all lectures) and re-pasted hands-off. New scripts 44, 49, 50 and `quotes/inventory_cards.py`; new process "Apply a client review to overlays built by hand".
- 2026-12-03 — L1 paste done: 34 cards verified on contact sheets. 5 hand-built cards had narrow text boxes and were re-broken (`PASTE_TRIES`/`PASTE_STEP` env vars added to `paste_all.py`); L1 29 V4 and L1 33 hand re-broken for notes 111 / no stub line; L1 29 V4 raised one line (note 112).
- 2026-12-03 — Client rule: max 6 lines per card, longer quotes split into two (MAX_LINES 7 → 6; affects L2 #21 and L3 18 if re-run). L1: Text 19/21/22 split (52), card changes timed to the on-screen window; Text 13/16 changes moved earlier (56); Text 05/07/24 in-zoom removed and 4 V10 pop-ins fixed (55); Text 16 → BG plate 6, Text 29 → BG plate 8 (unused). New scripts 51–56.
- 2026-12-03 — L1 attribution: editor fixed Text 03 V8; `copy_layer.py` copied it to 04–16 and 17–33 (01 list and 02, whose V8 the editor disabled, skipped). Nests 17–33 keep their V8 Motion offset (0.5, 0.4514); `copy_layer` brings the source's 0.5, 0.5, so new `57_set_motion_position.jsx` puts it back (check: attribution centre row 1525 as before). Note 081: Text 17 V6 disabled, V4 re-pasted with "…Since Rome was a city without commerce…" (`quotes/L1_paste_note081.json`). **GOTCHA: L1 card changes are a MASK WIPE** on the card's Graphic, plus Opacity/blur keys. ExtendScript can't see masks, so 13/51/54 don't list them, and 52/56/58/59 move or clear only the Opacity/blur keys, never the wipe. Card timing changes in L1 are the editor's (hand) job; scripts 58/59 (written for 081) are not to be used on masked cards.
- 2026-12-03 — Line breaks, from the user's hand fix of Text L1 07: comma-break rule retired (`COMMA_RULE = False`); weak-word carrying limited (always for the/a/an/and/of, other weak words only if the line stays ≥ 85% full), and a new sentence's first word is carried down (line may then be ≥ 75%). Existing L1 cards were NOT re-pasted (6 cards would differ slightly; listed for the user).
- 2026-12-03 — L2 pass with the L1 lessons: 28 cards re-broken under the new rules (`quotes/L2_rebreak_review.md`); L2 02 + 23 others re-pasted. Hand-styled L2 03/04/18/19b/25 held back (04, 19b, 25 had slipped into the first list: caught after L2 02, nothing else touched). New guard: config `hand_styled` + `ALLOW_HAND` in `paste_all.py`. L2 19b V6 (quote 21) is 7 lines → needs a split; waiting on the editor (19b is hand-styled). L2 backgrounds are all the template image: the editor does those.
- 2026-12-03 — L2 21–21d re-judged per the user ("keep line count down, as even as possible"): q23 and q24 re-broken at clause ends; q25 = the user's 21c version pasted into 21b V6 and raised 9 px to match 21c exactly. New script `60_set_card_keys.jsx` (exact Opacity/blur keys on a card; written, not yet needed).
- 2026-12-03 — L2 19b split (quote 21 was 7 lines): first half on V6 (fade-out added 585–679), second half on V5 (the template's spare card layer: enabled, its clip extended with new `61_set_clip_end.jsx`; graphics only). The editor re-timed V5 by hand (clip 489–3133, in 632–766) and typed the second half, then V5 was raised 116 px (`29_shift_text`) so both cards' bottom lines sit at row 1052. A card on V5 starts one line lower than on V6: always measure and match. **GOTCHAS:** (1) Program Monitor rulers or a guide box make `locate_monitor` fail (aspect ≠ 16:9): turn them off before pasting. (2) `paste_all.py` used to isolate the card BEFORE finding the monitor, so a monitor failure left V4/V6/V8 disabled. It now finds the monitor first; if layers were left off, re-enable them with `30_unhide.jsx`.
- 2026-12-03 — L2 attribution: the editor fixed L2 20 V8 (book title in gold ITALIC small caps, no quotation marks); `copy_layer.py "Text - L2 20" V8 …` copied it to all 32 other L2 quote nests (the sample overlay "Text - L1 16" was left alone). **GOTCHA:** `copy_layer.py`'s check compares only the attribution's size and position, and an upright title measures the SAME as an italic one (L2 25 matched L2 20 before the copy). Always confirm the style by eye on crops of rows ~1530–1730 from a few targets, and copy only from the nest the editor names.
- 2026-12-03 — New process "Pull public-domain art for the disabled V1 areas": L2 has 21 disabled V1 areas. 43 Wikimedia PD originals were picked from contact sheets and downloaded to `06_Archival/L02/wiki`, plus an Artvee shortlist for the editor to download signed in. Scripts are saved in `tools/art/`.
- 2026-12-03 — Archival on V4: new `62_track_occupancy.jsx` (read-only) and `63_place_stills.jsx` (places stills without overlap). The first 7 stills are placed in the areas the editor had not covered (08:36 gap, 11:06, 12:14, 25:30 ×2, 31:21, 33:11) and checked on rendered frames. The Catiline print was scaled to 148 to crop its border.
- 2026-12-03 — Archival on V4: new `62_track_occupancy.jsx` (read-only) and `63_place_stills.jsx` (places stills without overlapping anything). The first 7 stills went into the areas the editor had not covered (08:36 gap, 11:06, 12:14, 25:30 ×2, 31:21, 33:11) and were checked on rendered frames. The Catiline print needed scale 148 to crop its border.
- 2026-12-03 — Wikimedia blocked script downloads of originals (429), so the editor downloaded the last 30 in a browser. 28 more stills were placed on V4 (all areas 11:06–36:10) and checked on rendered frames; 5 portrait or square paintings were repositioned so the faces show.
- 2026-12-03 — Extra archival on on-camera dialogue (L2): 9 stills placed on V4 with the Mango label. Brutus 06:21 (Hamilton, David), Hannibal's mercenaries 11:29, Piranesi Forum 12:39, Social War map 21:18, Gracchus 26:26, Harrington 28:24, Madison 30:02, *Roses of Heliogabalus* 35:22. Scans needed reframing (Piranesi had a red arrow mark and a white margin; the Rothert map shows caption and legend boxes).
- 2026-12-03 — Rule check from the editor: each art section needs at least 2 images (6–10 s each). A single image is fine only where the section sits between two text overlays (the Social War map at 21:18). Second images added on V4 with the Mango label: Motte *Hannibal Crossing the Rhône* (11:29), Lorrain *Capriccio of the Forum* (12:46), Mirys *Sulla Proscription* (26:36), Hollar *Harrington* (28:33), Christy *Signing of the Constitution* (30:12), Alma-Tadema *A Pompeian Scene* (35:32). The editor rejected a bare book title page as art, so use pictures of the ideas or the people instead. Also search Artvee each round, not only Wikimedia.
- 2026-12-03 — V5 paper texture and V6 adjustment layer copied from the editor's 11058 pair onto all 52 of Claude's L2 stills with the new `runner/stack_paste.py` and `scripts/64_stack_layers.jsx`. Every pair matches its still's range exactly. Spot frames were rendered and match the editor's look.
- 2026-12-03 — At 28:33 (41129–41321) the Hollar Harrington engraving was swapped for Jan Steen's *A Twelfth Night Feast* (active; a Twelfth Night cake shared at the table matches the cake-cutting example). The V4 clip was removed; the project item stays in the bin. The Jordaens *The King Drinks* is a spare in wiki.
- 2026-12-03 — At 21:18 (30684–30831) the Rothert Social War map was swapped for Motte's *Vercingétorix Surrenders to Caesar*. The editor prefers a scene of people over a map when he talks about people (allies and foreigners making demands). Map kept in the bin.
- 2026-12-03 — 21:18: the editor kept the Social War map (30684–30831, back with its earlier framing: scale 230, position 0.55/0.62) and added Piloty's *Thusnelda in the Triumph of Germanicus* after it (30831–30943, 4.7 s, up to the next text overlay). The V5/V6 pair was extended to 30943 to cover both. The Motte *Vercingétorix* is a spare.
- 2026-12-03 — New process: rack-focus blurs on V14 at cut points (`runner/blur_paste.py`, `tools/art/pauses.py`, `64_stack_layers.jsx` mode `free`). 18 blurs added to L2, each with its marker on the cut.
- 2026-12-03 — Blur rule from the editor: blurs only on image→image or image→professor cuts, never where a text overlay ends or comes in under the blur. Removed the V14 blurs at 31084, 1986 and 27086 (15 of Claude's remain, plus the editor's 3).
- 2026-12-03 — At 30:42 (44168–44379) Cole's *Desolation* was swapped for Alma-Tadema's *The Vintage Festival* (wiki): a torch-lit Roman religious procession, to match "religion and morals". The editor had already used the Artvee *Sacrifice In Front Of A Roman Temple* elsewhere. The Cole V4 clip was removed; its project item stays in the bin. Mango label; the V5/V6/V7 layers and the V14 blur at 44168 stay.
- 2026-12-03 — New process: background plate images. All 29 L2 plate nests now have their own cityscape or wide image on V2 instead of the Maccari *Cicero* (`scripts/65_swap_plate_image.jsx`, `tools/art/bg_swap.py`, plan `tools/art/bg_plan_L2.json`). Every plate was rendered and checked; L2 22 was rescaled to 150 to crop a border.
- 2026-12-03 — Plate L2 12: Turner's *Snow Storm* read as an abstract swirl in the plate look (editor: "hard to tell what it is"), so it was swapped for Cort's *Battle of Zama* (Carthage's mercenaries and elephants). L2 14 moved from *Zama* to the *Battle of Actium* so *Zama* isn't on 12 and 14 with only one overlay between. Lesson: soft, atmospheric paintings with no hard edges don't survive the plate look.
- 2026-12-03 — New process: music bed. The editor's A5 song is looped through L2 as one rendered WAV (`tools/audio/loop_bed.py`, `scripts/68_place_music_bed.jsx`, check with `scripts/67_export_track_audio.jsx`), replacing the single clip at 430. The copy/paste-and-crossfade attempt was dropped (unreliable on .mov audio).
- 2026-12-03 — L2 05 lengthened by the editor: BG zoom re-keyed (`14`, bgTrack 9), `15` = 0.0000, Uniform Scale on. Rule: after a retime, check only the overlays the editor names, not all of them. `37_probe_bg_transform.jsx` now takes `bgTrack`.
- 2026-12-04 — At 12:00 (V4 17254–17436) *Hannibal's Army Crossing the Rhône* was swapped for Hubert Robert's *Demolition of the Houses on the Pont Notre-Dame* (1786, wiki, 1774×961, scale 243) to match "dispossessed of property", at the editor's request for an 18th-century French cityscape. The Hannibal V4 clip was removed; its project item stays in the bin. Placed with `63_place_stills.jsx`, Mango label; the V5/V6/V7 layers and the V14 blur at 17254 stay. Checked on a rendered frame (17320).
- 2026-12-04 — At 18:25 (V4 26421–26634) Poussin's *Hannibal Crossing the Alps* (elephant) was removed at the editor's request; its project item stays in the bin. Benjamin West's *The Departure of Regulus* (wiki, already downloaded, scale 185) was placed as a stand-in, Mango label, checked on a rendered frame (26493). The editor wants Roman soldiers or an army here; Royer's *Vercingetorix Throwing Down His Arms* (Commons) was offered as the replacement. Note: when swapping a V4 still, find the new file first and only then remove the old clip, so a failed lookup can't leave a gap.
- 2026-12-04 — 18:25: the editor kept West's *The Departure of Regulus*. The Royer *Vercingetorix* was downloaded to `06_Archival/L02/wiki/` but not used.
- 2026-12-04 — At 19:02 (V4 27362–27580) Vanderlyn's *Caius Marius Amid the Ruins of Carthage* was swapped for Ettore Forti's *Roman Street Scene* (wiki, 1000×800, scale 415). The editor wanted ordinary citizens in a street, nothing opulent. The Vanderlyn project item stays in the bin. Mango label; V5/V6/V7 are unchanged. Checked on a rendered frame (27400): soft from the upscale, but it reads well.
- 2026-12-04 — L2 19b: tried to bring card 2 on by 21:09:22 (timeline 30478, nest 497). Extended the V5 clip head to 340 and moved the opacity/blur keys, but the text layers' masks keep their own timing, so the card still came on late. A failed `56` run also moved V6's fade-out early. The editor fixed it by hand. Added cautions under step 10 (masks, the 56 bug, the head-trim gotcha).
- 2026-12-04 — 28:47 cake story (Harrington's two girls dividing a cake): the editor trimmed the Harrington portrait to V4 41335–41450 and left a gap. Jordaens' *The King Drinks* (wiki, 5368×4961, scale 78) went into the gap at V4 41450–41623, before Steen's *Twelfth Night Feast*. Mango label; V5/V6/V7 already covered the gap. Checked on a rendered frame (41530). Offered as an alternative: Greuze's *Le gâteau des rois* (1774), which shows a family cutting the cake.
- 2026-12-04 — 28:47: at the editor's choice, Greuze's *Le gâteau des rois* (wiki, 1414×1100, scale 294) replaced the Jordaens at V4 41450–41623. The Jordaens project item stays in the bin. Mango label. Checked on a rendered frame (41530).
- 2026-12-04 — 30:34 (V4 43996–44241): *Scene at the Signing of the Constitution* was swapped for Lemonnier's *In the Salon of Madame Geoffrin in 1755* (wiki, 1400×904, scale 297). The editor wanted Montesquieu-era France rather than America. The Signing project item stays in the bin. Mango label; V5/V6/V7 unchanged. Checked on a rendered frame (44100).
- 2026-12-04 — 36:36 (V4 52662–52753): Monet's *Houses of Parliament, Sunset* (too abstract) was swapped for Canaletto's *Westminster Bridge on Lord Mayor's Day* (1746–47, wiki, 1038×773, scale 400). The Monet project item stays in the bin. Mango label; V5/V6/V7 unchanged. Checked on a rendered frame (52710): very soft from the upscale, and Westminster Hall/Abbey sits at the right edge.
- 2026-12-04 — New process "Pick image moments from the transcript before the editor makes gaps (L3)": 25 moments (74 images) listed in `06_Archival/L03/L03_image_moments.md`, waiting for the editor to check them.
- 2026-12-04 — L3 moments re-timed to the rhythm of his speech (editor's note): new `tools/art/speech_env.py` (pause finder). In/out points and image changes now sit on real pauses. The short 33:18 spot is back. 26 moments, 78 images.
- 2026-12-04 — L3 art picks: 70 Wikimedia PD originals for the 26 moments downloading to `06_Archival/L03/wiki`; picks table in `06_Archival/L03/L03_art_picks.md`. `dl.py` destination is now set with `ART_DEST`. One optional Artvee item for the editor (Stearns, M14).
- 2026-12-04 — V4 imagery rule: portraits are allowed sparingly, but favor scenic imagery. The editor added 3 Artvee Washington images in `06_Archival/L03/artvee/` (Peale *Washington at Princeton*, Trumbull *Washington at Trenton*, Sadd after Schussele *Washington and His Family*) for M14.
- 2026-12-04 — V4 imagery rule: no political cartoons or caricatures. Rowlandson's *A Mad Dog in a Coffee House* was dropped from L3 M20. The editor downloaded the L3 Wikimedia picks by hand from `L03_wiki_links.html` (direct `Special:FilePath` links), after script downloads hit 429 again.
- 2026-12-04 — L3 M13: the Microcosm Guildhall plate looked like a cartoon to the editor and was replaced with Ferrers' *Court of Chancery during the reign of George I* (painting c.1725), plus optional *The Jury* (John Morgan, 1861). Very large Commons originals (Martin's *Louis XV*, 21568 px) show white in a browser; link to `Special:FilePath/<name>?width=3840` instead.
- 2026-12-04 — L3: 70 stills placed on V4 with `63_place_stills.jsx` (bin "L03 Archival (Claude)", Mango, blend 18), exactly on the speech-snapped ranges in `tools/art/L3_moments.json`; no other track changed. Where a moment had fewer picks than slots, slots were merged (M02, M06) or the rest left on camera (M10, M15, M20, M21). Checked on 9 rendered frames. Two gotchas: (1) **escape non-ASCII in ARGS** (`json.dumps` with the default `ensure_ascii=True`); raw UTF-8 accented names (Brazilië, Félix, Château) arrive garbled and imports fail. (2) The first `importFiles` from the SMB share **hung on an empty "Import Files" progress box** for 10 min (Premiere at ~3% CPU). The editor clicked Cancel, the other 69 imported in about a minute, and the cancelled file was re-placed alone. If a placement run looks frozen, screenshot first (`screencapture -x`) and look for that box.
- 2026-12-04 — L3: the 2-image rule was missed at 9:01, 17:24 and 35:42 (single images not between overlays). Second images added: Monamy *English East Indiaman*, Surikov *Morning of the Streltsy Execution*, Hogarth *A Midnight Modern Conversation* (73 stills on V4). Tall marine paintings at fill size show only sky when top-aligned; centre on the hull instead (Position y ≈ 0.4). `61_set_clip_end` and `64 trim` refuse TIFF stills, so a one-off script set the V4 end. V5 paper + V6 adjustment copied from the editor's pair at 1596 (232 f) onto all 73 stills with `stack_paste.py` (now takes `SEQ` and `SRC_LEN`). Every pair matches its still's range; V1 and V9–V13 unchanged; spot frames rendered.
- 2026-12-04 — L3 framing pass after the editor's V7 zooms: rendered 2 frames per still (12% in and 12% from the end, 146 frames) and checked all 73. 11 were reframed with the new `scripts/69_set_still_position.jsx` (Motion Position y on V4): Hampton Court, van Spreeuwen scholar, East Indiaman, van de Velde farm, van der Neer skaters, Canaletto Terrace, Joli *Prospect* (city through the arches), Microcosm King's Bench, Ziem, St Paul's (dome), Wright *Iron Forge*. **Lesson:** the blanket "top-align tall images" posY from placement (0.8 × top) is wrong for landscapes and marines, where the subject sits low. Pick the subject's vertical fraction f per image and use y = 0.5 + (0.5 − f) × scaledH / 2160, clamped. Higher y shows MORE of the top.
- 2026-12-04 — L3 background plates: all 27 `Background Plate - L3 ##` nests swapped off Maccari *Cicero* with `bg_swap.py tools/art/bg_plan_L3.json` (bin "L3 BG Plates (Claude)", Mango), using images from L03 and L02. 3 flat plates re-swapped (08 Piranesi *Campo Vaccino*, 17 Canaletto *Westminster Bridge*, 18 Microcosm *Royal Exchange*). All 27 nests rendered at frame 900 on an auto-contrast sheet, and lecture frames checked under the text.

- 2026-12-04 — "tidy up": `39_close_other_sequences.jsx` needs ARGS `{"keep":"<lecture sequence>"}` (it errors without it). CLAUDE.md updated.
- 2026-12-04 — Editor note "00:21:17" = 0 min 21 s 17 f (frame 521), not 21:17. Read editor timecodes as HH:MM:SS:FF, or MM:SS:FF when the hours are dropped. Covered the mismatched V1 cut at 524 with Cole *Consummation* (V4 392–552) and Cole *Destruction* (552–648), leading into Turner *Dido*; both snapped to pauses and rendered.
- 2026-12-04 — Editor rule: each V4 image runs 8–12 s. L3 1:42–2:12 re-split: Ecnomus 2454–2651, Actium 2651–2911, new Artvee 406071mt (Baroque warrior with a round shield, for the "larger buckler") 2911–3170, Position y 0.72. V5/V6 pairs retimed with a one-off script that sets start/end (adjustment layers and stills only). The editor's V7 zooms are left for the editor to retime.
- 2026-12-04 — L3 2:51–3:08 (editor note; the editor will retime overlays 01/02 around it): Monamy *Ships of the Red Squadron at Anchor* (V4 4101–4301) and Serres *English Ships Coming to Anchor in a Fresh Breeze* (4301–4505), downloaded as 3840 px via `Special:FilePath/<name>?width=3840` (no 429), changes snapped to pauses. V5/V6 still to paste on 392, 552, 2911, 4101, 4301.
- 2026-12-04 — L3 4:51:06–4:59:11 (editor OK to break the 8 s rule): Turner *Battle of Trafalgar* (6992–7058, on "England was famous for its naval supremacy") and Chambers *The Constitution and the Guerriere* (7058–7187, scale over 1.16 to crop its dark edge, on "The United States… has naval supremacy"). Phrase timing read from the 20 ms speech envelope. V5/V6 still to paste on 392, 552, 2911, 4101, 4301, 6992, 7058.
- 2026-12-04 — The editor moved the L3 Trafalgar → *Constitution* cut from 7058 to 7091, onto the spoken words "United States" (Trafalgar 6992–7091, Constitution 7091–7187), and added V5/V6/V7 there. Rule: when an image shows what he names, cut ON the name. Envelope-based phrase estimates ran about 1.4 s early here, so check the word itself. V5/V6 still to paste on 392, 552, 2911, 4101, 4301.
- 2026-12-04 — L3 5:36–5:55 (editor note "wonky cut at 5:46:22", V1 cut at 8326): V4 8067–8336 *HMS Superb leading the British Fleet to Constantinople, 1918* (IWM ART 2613, painted, public domain on Commons), from "Those days are over" through "a nuclear weapon and a naval fleet", cut at the 8323–8336 pause; then 8336–8524 Tillemans *Commons In Session* (c.1709, posY 0.42, soft at 1067 px but OK at 389 %) through "political house in order… Montesquieu turns to England". Frames 8100/8300/8360/8500 rendered OK. **Lesson:** when he speaks about the modern world (nuclear weapons, modern fleets), the image should be modern too, not period. Use painted war art (IWM "Art.IWM ART …", search `Art.IWM ART <subject>` on Commons), never photos. Wikimedia has almost no public-domain *paintings* of nuclear subjects; the hits are photos. Rejected: the Cleveley *Spithead* scan (gilt frame and colour bars in shot). Downloads keep the Commons name with spaces, not underscores.
- 2026-12-04 — V5/V6 pasted on the L3 5:36 stills (8067, 8336) with `SEQ=… SRC_LEN=200 python3 runner/stack_paste.py 4101 "L03 Archival (Claude)" 8067 8336`. Frames 8200/8450 rendered OK. **Tripped:** the old source pair at 1596 had been moved by the editor, so the script stopped with "expected one clip per track at 1596, got 0". Before pasting, list V4–V7 around the targets (`v4range`-style listing) to pick a live source pair and to skip spots the editor has already stacked. This time 0:10–0:27, 1:42–2:12, 2:51–3:08 and 4:51 already had V5/V6/V7.
- 2026-12-04 — L3 6:12–6:29 (editor note "2 awkward cuts around 6:17:13"; V1 cuts at 9067, 9123, 9310): V4 8947–9143 Gérôme *The Death of Caesar* (Walters 37884), from the pause after "toward the end of the book on the Romans" through "disabuse… romanticizing politics. He's obviously impressed with ancient"; cut ON "Roman virtue" (9143) to David *Oath of the Horatii* (Google Art Project copy), out at the 9338 pause after "But he's not naive", before overlay 04 (V9 at 9479). Horatii posY 0.44 → 0.37 with script 69 (0.44 cut off the feet). Rejected Couture *Romans of the Decadence* (several nude figures, wrong for a course lecture). V5/V6 pasted from the 4101 pair (`stack_paste.py 4101 … 8947 9143`, SRC_LEN=200).
- 2026-12-04 — L3 04 card 2 ("…a being whose greed for power…") came on while he was reading it (fully on at 7:13:15, reading starts about 7:11:19). The editor asked: retime by moving the nest layers, not the keyframes. New `70_shift_card_change_clips.jsx` with d -72: V4 card 1 razored at nest 500 and its right piece slipped (fade-out 810-904 → 738-832); V6 card 2 moved 754 → 682, end kept at 1319 (fade-in 842-976 → 770-904). Card 2 is now fully on at nest 904 = timeline 10335 (7:10:15). The seam at 9931 and the change were checked on rendered frames (9925/9935/10190/10230/10300/10345).
- 2026-12-04 — L3 9:07 (editor: "imagery more aligned with the arts and the sciences of the time"): the V4 *English East Indiaman* (13156–13350) was swapped in place for Pannini *Picture Gallery with Views of Modern Rome* (1757, Google Art Project, posY 0.36 for the figures at the bottom), timed to "the continual progress in the arts and the sciences… the title The Spirit of the Laws". The V5/V6/V7 at 13156 were kept. The East Indiaman V4 clip was removed; its project item stays in the bin. Wright of Derby *Orrery* / *Air Pump* are already at 43:17 and the Lemonnier Geoffrin salon is in L2, so they weren't reused. Frame 13250 rendered OK.
- 2026-12-04 — L3 9:00:10–9:08:04 (V4 12946–13156): the editor asked for **English** commerce under "commercial spirit… predominant right now in England". The Danish timber bark was swapped for Monamy's *English East Indiaman* (same file as before, from the bin), posY 0.12 so the hull and waterline show (0.25 cut off at the waterline). V5/V6/V7 kept. The Danish V4 clip was removed; its project item stays in the bin. Frame 13051 rendered OK. **Lesson:** when he names a country, the image should be from that country, not just the right kind of subject.
- 2026-12-04 — L3 9:45–10:14 (editor: "physics, biology and then politics"): V4 14040–14255 Vermeer *The Astronomer* (posY 0.6), on "laws are relational… the laws of physics… bodies that are in motion"; 14255–14465 Rembrandt *Anatomy Lesson of Dr Nicolaes Tulp* (0.53), on "the laws of biology… biological phenomenon"; 14465–14739 ter Borch *Ratification of the Treaty of Münster* (1648, 0.44), on "apply the same idea to human beings and to politics. Political laws… within a particular regime". All cuts fall in pauses. Overlay 05 (V9–V13) still covers 14040–14262: the editor said they retime overlays around the paintings. V5/V6 pasted from the 4101 pair (SRC_LEN 200). Frames 14150/14360/14600 rendered OK. Not used: Hogarth *Election* (already at 34:38), Bezzuoli *Galileo* (300 px only).
- 2026-12-04 — L3 10:51:14 (editor: awkward cut, V1 at 15638, between overlays 06 and 07): V4 15624–15895 Beaufort *Brennus jetant son glaive dans la balance* (18th c., posY 0.42; the scan's dark frame edges fall outside the fill crop), on "a long tradition in political philosophy… justice is whatever is in the interest of the stronger… might is what makes right"; 15895–16092 Giaquinto *Allegories of Justice and Peace* (1754, posY 0.58), on "Montesquieu wants to disabuse us of that idea… misidentified as a relativist". It runs under the start of overlay 07 (V9 at 16016), to the 16092 pause. Frames 15700/15990 rendered OK. Not used: Jamin *Le Brenn* (nudity, 1032 px), Lehugeur Brennus (book illustration, 1213 px). V5/V6 pasted from the 4101 pair.
- 2026-12-04 — L3 11:51:20 (editor: awkward cut, V1 at 17086, after overlay 07): V4 17062–17346 La Hyre *Allegory of Geometry* (1649, 2000 px, scale 248), on "So the point is, just as equality of the radii is the true essence of a circle. Same with justice… equity intrinsic to justice"; 17346–17541 Lorenzetti *Allegory of Good Government* (Google Art Project, placed with `over` 1.45 → scale 151, posY 0.6 to crop the wall, doors and inscription band in the scan), on "does Montesquieu think there can be a universal model of politics… universal concepts in geometry". Both cuts fall in pauses. **Tip:** for a scan with surroundings (frescoes, museum photos), place it in its own `63` call with a bigger `over` and frame it with `69`. Frames 17200/17441 rendered OK. V5/V6 pasted from the 4101 pair.
- 2026-12-04 — **Workflow change (editor):** every new V4 still gets its V5 paper texture and V6 adjustment layer in the same pass, without asking: place, render a check frame, then `stack_paste.py`. Give a short "hands off Premiere" note just before the paste. Copy from a live source pair; in L3 the pair at 4101 (200 f) is used, because 1596 was moved. V7 ZOOM stays with the editor.
- 2026-12-04 — L3 12:10:20 (editor: "one more image… of a mathematician in China"): V4 17541–17700 Kircher engraving *Matteo Ricci and Xu Guangqi* (1667; Xu translated Euclid with Ricci), posY 0.5 on faces and torsos, on "that makes geometry possible here. It makes it possible in China and anywhere else". It runs 6.6 s to the 17700 pause (a quick beat the editor asked for), partly under the start of overlay 08 (V9 at 17665). The editor had already retimed the Lorenzetti to 17312–17541. V5/V6 pasted straight away (new standing rule). Frame 17600 rendered OK.
- 2026-12-04 — L3 14:05:19 (editor: awkward cut; V1 jump cuts at 20311/20326/20391): V4 20238–20432 *The Ideal City* (Walters, c.1480, scale 168), on "to curb the enthusiasm of those who wish to simply impose any kind of universal blueprint of politics, just simply everywhere"; 20432–20705 Vanmour *Ambassador Cornelis Calkoen at his audience with Sultan Ahmed III* (Rijksmuseum SK-A-4078, 1727–30, posY 0.38), on "how different peoples at different times, in different locations have a different character". Both cuts fall in pauses. V5/V6 pasted straight away. Frames 20320/20560 rendered OK. Not used: Tiepolo *Planets and Continents* (mostly sky in a 16:9 crop); Blaeu 1630 world map (border allegories are nudes, not peoples).
- 2026-12-04 — L3 14:03–14:19, the editor asked to add the Blaeu map so three pictures share the stretch: Ideal City 20238–20432 (unchanged); Blaeu *Nova totius terrarum orbis* world map (1630) 20432–20590, placed with `over` 1.28 and posY 0.526 so only the map shows (the border allegories are nude and are cropped out); Vanmour Calkoen audience moved to 20590–20767 (breath dip at 20590, out at the 20767 dip). The old Vanmour V4 clip was removed; the V5/V6 at 20432 were retimed to 20432–20590 with `retime_v56`, and a fresh pair was pasted at 20590. Frames 20510/20680 rendered OK. The Blaeu file was renamed back to its Commons name (`.png`; it had been saved as `.png.jpg`).
- 2026-12-04 — L3 15:18:03 (editor: awkward cut; V1 cuts at 22035 and 22211): V4 21972–22168 *John Signs the Great Charter* (Doyle, *A Chronicle of England*, 1864 colour plate; `over` 1.15 to crop the page margins, posY 0.549), on "a constitution devoted to liberty… to prepare us for his analysis of the English constitution"; 22168–22430 Tillemans *Queen Anne in the House of Lords* (c.1710, posY 0.32), on "a classification of regimes… what England got right". Cuts fall in pauses. V5/V6 pasted straight away. Frames 22070/22300 rendered OK. Not used: Thornhill Painted Hall ceiling (only modern CC photos on Commons, not public domain); Sims *King John Assenting to Magna Carta* (1925 mural, chaotic).
- 2026-12-04 — L3 15:15:12 (V4 21972–22168): the Chronicle of England Magna Carta plate was swapped for Turner *The Prince of Orange, William III… Landed at Torbay, 1688* (1832, National Gallery, posY 0.384 on the barge with the Orange standard; the scan's black border falls outside the fill crop). **Why:** the editor questioned the plate. It was a Victorian book chromolithograph (storybook look next to oils), it shows 1215 rather than the 1688 settlement Montesquieu admired, and it was low-res. V5/V6 at 21972 kept. The plate's V4 clip was removed; its project item stays in the bin. Frame 22071 rendered OK. **New standing rule (editor):** think through *why* for every pick (subject, era, medium, quality, repetition) and give the one-line why in the report.
- 2026-12-04 — L3 09 after the editor's retime (overlay now 24231–24802; middle cut out, tail pieces in at nest 1043 (BG) / 1065 (text) / 1221 (border)). The text nest has ONE card (V6, static), so no text fix was needed. BG zoom re-keyed with `14_bg_zoom.jsx '{"nest":"Background Plate - L3 09","stackStart":24172,"bgTrack":9,"zoomFrom":125,"zoomTo":100,"zoomFrames":1399}'` (125 → 119.73 → 115.19); `15` = 0.0000, Uniform Scale on (37). Seam at 24548 rendered clean (24540 vs 24556 differ only by paper grain). **Found, not changed (asked the editor):** the V9 "text scaling" adjustment layer now starts at 24053 and ends at 24802, both mid-shot (V1 clips 23819–24119 and 24446–26972). It holds Scale Height 125 before its first key and after its last, so the camera punches in 25% at 24053 and pops back out at 24802 (rendered 24045/24060 and 24790/24815). The fix needs either key VALUES changed (55-style: first/last Scale Height key → 100) or the editor's own trim, so it went back to the editor. `14` has no dry-run output; run it directly and check with `15`.
- 2026-12-04 — L3 11 card 2 ("Political liberty is found only in moderate governments…") was still wiping in when he started reading it (fully on at 27630; he reads it from about 27564, after "he's teeing up, of course, England. To be sure…"). `70_shift_card_change_clips.jsx '{"nest":"Text - L3 11","out":"V4","in":"V6","d":-90,"razorAt":400,…}'`: card 1 fade-out 27464–27558 → 27374–27468 (starts in the pause after he finishes card 1 at about 27357); card 2 fully on at 27540, inside "so the laws are not your enemy… What is political liberty?…". The razor seam (27270/27282) and the hand-off into the `Text - L3 11b` tail at 27903 (27898/27908) render identical apart from paper grain. No keyframes edited.
- 2026-12-04 — **L3 12–27 late-card sweep (editor asked).** Two-card nests: 12, 13 (+13b), 14, 15 (3 cards), 16, 18, 24, 26; single-card overlays (17, 19–23, 25, 27) can't be late. The scan (`scripts/helpers/cardscan.jsx`) lists the enabled cards and Opacity keys (as nest frames) per nest; these were mapped to timeline frames per piece (t = piece start + nest f − piece in) and compared with reading starts from the transcript (check the transcript text itself; char-rate estimates misjudged 13b). Every change had been placed with card 2 fully on 0.5–3.5 s AFTER he starts reading it. **Fixed with clip moves only (script 70):** 13b d −90 (card 2 fully on 34679, he reads 34729), 14 −90 (38010 vs 38041+), 16 −66 (42929 vs 42971+), 18 −90 (47484 vs 47561). **15b** (the V5 card spans three clips, so 70 refuses): the static middle V5 clip was trimmed 881 → 815, the V5 fade-out tail clip moved −66 (fade 864–908 nest = 39721–39765), and V6 moved −66 with its end kept (fully on 39837 vs 39867); `scripts/helpers/shift15b.jsx`. Seams and card-on frames rendered clean. **Not fixable without faster fades (key edits → editor):** 12 (about 1.5 s between quotes), 13 and 24 (read straight through), 15a (about 2.6 s), 26 (about 4 s). The crossfade from card 1 starting out to card 2 fully on takes 166 f (6.9 s), so a lead-in shorter than about 7 s can't hold it unless card 1 fades while still being read.
- 2026-12-04 — L3 12 fixed by the editor by hand: slipped the card layers inside `Text - L3 12` (V4 keys −30 → fade 850–944; V6 −25 → 799–1356, fully on at nest 1021 = timeline 29753); no keyframes edited. Checked on renders: card 1's intro wipe (also 30 f earlier) still finishes before he reads it (29320 clean); card 2 is fully on at about 29740, as he starts "political liberty consists in security". Trade-off the editor accepted: card 1 starts fading at 29582, about 5 s before he finishes its last sentence (about 29698). **Editor's method for back-to-back quotes:** slip both card layers (whole clips) a little earlier, splitting the difference.
- 2026-12-04 — **L3 13 / 15a / 24 / 26 back-to-back card changes** shifted using the editor's L3 12 method: whole clips slipped earlier, no keyframes edited. Script 70: 13 d −40 (razor 240; card 2 fully on at about 33776), 24 d −40 (razor 500; about 55727), 26 d −38 (razor 350; about 58255). 15a was done with `scripts/helpers/shift15a.jsx` because card 2 sits on V5, not V6: V4 razored at nest 250 with the right piece slipped −30 (fade 447–541), and the V5 card clip 321–631 slipped −30 in place (fully on at nest 594 = 39413; he reads "The two will be bound" at about 39410). Rendered the seams (33563/33575 and 39063/39075 differ only by grain and zoom) and the card-on frames (33780, 39418, 55730, 58260): all clean. Trade-off, as on 12: card 1 starts fading during his last words of it.
- 2026-12-04 — L3 21:14:01 (editor: awkward cut; the V1 cut is at 30580, where the editor's V2 zoom ends): V4 30386–30673 Gainsborough *Mr and Mrs Andrews* (posY 0.555, so Mr Andrews' hat clears the top) and 30673–30952 Gainsborough *The Mall in St James's Park* (posY 0.22), cut on the pauses at 30386, 30673 and 30952. **Why:** he is defining political liberty as citizens' sense of security and their trust that law won't be used arbitrarily against them. Westminster and court images were the obvious first picks, but the Canaletto procession (22:59) and the King's Bench plate (25:18) are already in the cut, as is a run of courts at 25:10–25:34, so I avoided them. Checked for repeats with `scripts/helpers/v4names.jsx` before picking. V5/V6 pasted from 4101. Frames 30500, 30580 and 30800 rendered OK.
- 2026-12-04 — L3 21:56:19 and 22:11:18 (editor: awkward cuts at 31603 and 31963, despotism passage): V4 31528–31750 Bonati *Esther before Ahasuerus* (posY 0.54) and 31750–31990 Hubert Robert *The Bastille* (1789), cut on the pauses at 31528, 31750 and 31990. **Why:** one man's will as law, then arbitrary imprisonment. I avoided Ottoman and Russian scenes because the Vanmour sultan (14:17) and Surikov's streltsy execution (17:31) are already used; checked with `v4names.jsx`. I also skipped the Smuglewicz Esther (low neckline). V5/V6 pasted from 4101. Frames 31603, 31700 and 31963 rendered OK.
- 2026-12-04 — L3 25:20:14 (V4 36446–36657): the editor disliked the Microcosm *Court of King's Bench* plate (blown out) and asked for something on the same topic that isn't another wide painting of a crowd of officials, to break up the run (Ferrers Chancery, King's Bench, *The Jury*, Old Bailey). Swapped for Copley's *Lord Mansfield* (Chief Justice in robes), posY 0.798. The old V4 clip was removed with `rm_v4.jsx` (project item kept); V5/V6/V7 untouched. Frame 36550 rendered OK. Other Mansfield and Holt portraits on Commons were too small (under 800 px), a sketch, or not in robes.
- 2026-12-04 — L3 26:47:07 (cut at 38577, between overlays 14 and 15). The editor asked to cover the whole gap: V4 38371 (overlay 14 text ends) to 38817 (overlay 15 text starts), split at the pause at 38620: Fontebasso *Allegory of Justice* (posY 0.389), then Cruikshank's watercolour of the old Houses of Lords and Commons (posY 0.34). V5/V6 pasted from 4101. Rendered 38380, 38440, 38700 and 38800. **Note:** the stills sit under the V9 text-scaling tails (overlay 14's runs to 38424, overlay 15's starts at 38758), so the image is zoomed 125% there and pops at those edges. That's the editor's V9; mentioned, not changed.
- 2026-12-04 — L3 26:30:12: the editor moved the Fontebasso/Cruikshank pair to 38424–38670–38955 and asked for one more from 38172 (overlay 14 has faded out by about 38200). First placed Vermeer *Woman Holding a Balance*; the editor then asked for a magistrate, so it was swapped for Largillierre *Portrait of a Magistrate at the Parlement of Paris*, posY 0.958 (a tall portrait has to fill the frame width, so it frames tight on the face). V5/V6 pasted from 4101. Frame 38300 rendered OK. Rejected: Delacroix *Justice of Trajan* (chaotic crowd; the scan is a glare photo), Vierschaar engravings (dry architectural elevations).
- 2026-12-04 — L3 30:31:14: the editor spotted a repeated image. V4 43788 `L'Intérieur_du_Port_de_Marseille.jpg` and 43966 `Vernet-marseille-1754.jpg` are the same Vernet painting under two file names, so the file-name duplicate check (`v4dupes.jsx`) missed it. 43966–44165 was replaced with the BnF hand-coloured print *Vue de l'Hôtel de Ville de Marseille du côté du Port* (over 1.22, posY 0.465); V5/V6/V7 untouched; frame 44050 rendered OK. **Lesson:** duplicate checks must compare what the pictures show, not just file names. Render a frame of each still in a run, or compare downscaled images, when the same subject is used back to back.
- 2026-12-04 — **L3 17 split (7 lines → 3 + 4; client max is 6)** with clip moves only, no keys edited. The nest's spare template layers already hold the house fades: V4 (static, fade and wipe out at 520–614) and V5 (wipe and fade in 1875–1979, hold, fade out 2252–2346). Steps (`scripts/helpers/split17.jsx` + `fix17.jsx`, `shiftclip.jsx`):
  1. Enable V4 and V5 (`49_set_clip_enabled.jsx` with `seq` = nest name).
  2. Slip the whole V4 clip so it plays d1 = +216 later (in 85843 → 85627; set inPoint first, then outPoint). Card 1 now fades out at 736–830.
  3. Move V5 by d2 = −1112 (start 564), so card 2 is fully on at nest 867 = timeline 45250, just before he says "moderate" (about 45258).
  4. Push V5's fade-out past the end of the overlay (nest 1319) by razoring and slipping its tail in steps. **Each slip must be ≤ the static hold left after the fade-in**, or the piece jumps back before the fade-in. Razor at 1000 (slip 130), then at 1150 (slip 130); fade-out now 1400.
  5. Disable V6 (the 7-line card); nothing deleted.
  6. Paste the halves (`split_text()`): card 1 V4 = "…they had to be hardworking … their prosperity;", card 2 V5 = "moderate, in order … advantageous to them." (book-exact, lowercase start).
  **GOTCHAS:** (a) Razor BEFORE pasting means each V5 piece keeps its own text, so paste once per piece (paste list `quotes/L3_paste_list_17v5rest.json`, show_at 900 and 1250). (b) `paste_all.py` → `29_shift_text` moves only the EARLIEST clip on the track: with a razored layer it moved the wrong piece (to y 0.028) and failed. Fix per piece with `shiftclip.jsx {nest, layer, start, dy}`. All V5 pieces are now at y 0.35139 (233 px above the V6 position; the known V5 offset). Better order next time: paste and position first, then razor. Rendered 44800–45690 on the lecture: intro, card 1, the change, card 2 and the seam at 45377/45389 are clean. Trade-off: card 1 wipes out while he says "…to make their prosperity" (45119–45213).
- 2026-12-07 — **L3 18 and L3 22 split (7 lines → 4 + 3 and 4 + 4)** with the L3 17 method, clip moves only (`scripts/helpers/nestops.jsx`: ops `in` = slip to a new in-point keeping length, `move`, `razor`, `en` = enable/disable). Paste lists `quotes/L3_paste_list_18split.json` and `quotes/L3_paste_list_22split.json`. Better order used this time: slip/move/enable → paste → razor the V5 tail (so no per-piece pasting or y fixes).
  - **L3 22:** V4 in 85843 → 85645 (card 1 fades 718–812); V5 moved −1130 to 546 (fade-in 745–849); razor V5 at 1100, slip 200 (in 86397 → 86197; fade-out past the overlay end); V6 (7-line card) disabled. Card 2 fully on at timecode frame 52383, on the pause before "for they would".
  - **L3 18** (already had the England wool card on V6): split point moved to the sentence break "…hamper commerce. | It is in countries…" (4 + 3 lines; the speech timing via pause chain put that break at timecode frame about 46895). V4 piece 0 in 85544 → 85958 (fade 405–499); V4 piece 500–915 (old text) disabled; V5 moved −1443 to 233 (fade-in 432–536), razor at 700, slip 150 (fade-out 959–1053); V6 wool moved +230 to 903 (fade-in 991–1125). **The outer V12 and V13 Text - L3 18 pieces replayed nest 251–480** (a hold), and a card change can't sit inside a replayed stretch. So the second piece at 46838 was slipped in 251 → 480 (plays straight through), and the in-nest wool card was moved +230 to keep its timeline timing (fully on about 47483, before "England prohibits"). V9–V11 holds untouched.
  - **GOTCHAS:** (a) `paste_all.py` re-ENABLED the disabled V4 piece 500 (old 7-line text); re-disable after pasting and recheck with `32_list_clip_state.jsx`. (b) A quick locator that used `clip.start.seconds*24` reads about 0.1% high (46 frames at 32 min) because the timeline is 23.976. Use ticks/timebase (true timecode frames). The `L3_segs.json`/`L3_env.json` ×24 speech times are on the same inflated scale, so nest maths with both is consistent, but convert ×23.976/24 before rendering or quoting timecodes. (c) Pause-chain timing (fit sentence lengths between pauses) beat linear char interpolation by about 60 frames on L3 18.
  - Rendered L3 22 at 52100–52880 and L3 18 at 46600–47500 (including both sides of the outer cut 46838 and the V5 seam 47058). All clean.
- 2026-12-07 — **Even line breaks (editor, about L3 22):** lines on a card should be as even in width as possible; a shorter last line is fine. Two long lines over two short ones (fill-to-width `balanced()`) is not wanted. Keep the line count; search all break points for the most even widths (no weak line ends, last line ≥4 words; `scripts/helpers/even.py`), then hand-tune for natural phrase breaks. Applied to L3 22 cards 1 and 2 and L3 18 card 2 (paste list `quotes/L3_paste_list_even_1822.json`). **GOTCHA:** `paste_all.py` reported all five "pasted" but nest renders showed L3 22 unchanged and L3 18 card 2 holding a third, unplanned wrap. Its check only compares the line count and ink, so a re-break with the same line count can fail silently (likely cause: Premiere was in use during the paste). After any re-break paste, render the nest frames and compare the actual lines with the plan. The paste also re-enables disabled clips on other layers of the nest (L3 18 V4 piece 500 again), so re-disable them and recheck with `32_list_clip_state.jsx`.
- 2026-12-07 — Even-lines re-paste for L3 22 cards 1 and 2 and L3 18 card 2 done with hands off. Nest and lecture renders (46950, 52200, 52450) match the plan. The paste re-enabled L3 18 V4 piece 500 again (third time), so it was re-disabled. Always recheck after any paste into L3 18.
- 2026-12-07 — **Line shape REVISED (editor): lines taper.** The top line is widest and each line is a bit shorter (descending width; about 3% wobble is invisible), with the last line shortest. Lines are also narrower for space from the border: about 2,300 est px max instead of 2,660. Extra lines are OK up to 6. This supersedes the "as even as possible" entry above. Search all breaks for a taper with no weak ends (ALWAYS_CARRY plus prepositions and pronouns) and natural phrases; where none exists under the cap, ask the editor. Applied to L3 17 card 1 (4 lines: 2072/1709/1528/1497) and card 2 (5 lines: 2268/2061/1709/1445/1284), paste list `quotes/L3_paste_list_taper17.json`. **Razored card with a line-count change:** paste the earliest piece first (paste_all moves it to bottom-line-top 1052), then copy its y to the other pieces with `shiftclip.jsx` (dy = Δy×2160, here −117) BEFORE pasting them, so their placement check is already at target. The seam text matched (bright-pixel XOR about 0.15%).
- 2026-12-07 — **Card switches at punctuation (editor):** a quote split across cards changes only at a full stop, semicolon or comma, never mid-clause; full stop first. L3 17/18/22 comply.
- 2026-12-07 — **L3 17 re-split (editor: card 2 opening on "moderate," isn't great).** Card 1 is now "…hardworking … just, … moderate, … always to be tranquil;" (4 tapering lines, 2610/2377/2305/2196; a longer card can't taper under 2,300 without odd 6-line breaks, and the editor chose wider). Card 2 is "…finally, of frugal mores … advantageous to them." (4 lines, 1766/1709/1445/1284; leading "…" because it opens mid-sentence). The pause-chain timing showed he says "and finally" at the pause where card 2 was already fully on (nest 807, which the editor had set), so the switch stayed. My earlier "moderate ≈ 45258" was really "finally". V4 was slipped −35 (in 85685 → 85650; fade 713–807) so card 1 holds a beat longer into the "moderate…" clause. Paste list `quotes/L3_paste_list_taper2.json`, which also holds the editor's picks for L3 18 card 1 (the 4-line original breaks, 2525/2496/2334/2289) and L3 22 card 1 (4 lines, 2416/2051/2092/1408); both chosen over narrow 5–6-line versions with awkward breaks. Rendered 45000, 45250, 46600 and 52150 OK; the L3 17 V5 seam text matches.
- 2026-12-07 — L3 31:50 Carthage run (editor: 1 fine, 2 should be opulence, 3 ruin). Removed V4 45913 Marius and 46071 Regulus (`rm_v4.jsx`; project items kept), placed Giner capriccio at 45913–46071 (posY 0.40, scale 208) and Marius at 46071–46240 (same framing as before, posY 0.693). V5/V6/V7 were already on those slots, so they were left alone and no paste was needed. To keep a still's framing when re-placing it, read Motion Position/Scale first (`scripts/helpers/getpos.jsx`). Rendered 45820, 45990 and 46150 OK.
- 2026-12-07 — L3 33:19:08: one still (collier brig) between L3 18 and L3 19 → three about English commerce (see the picks file). Slot 1 reuses the brig's exact range 47918–48028, so its V5/V6/V7 stack was kept; new V4 at 48028–48104 and 48104–48205 (ends where L3 19's text nest starts), V5/V6 pasted from 4101 (`stack_paste.py … 48028 48104`). V7 ZOOM not added (editor's). Rendered 47970, 48066 and 48130 OK. **Artvee blocks automated fetches (403)** even for public search pages: give the editor search terms instead.
- 2026-12-07 — L3 20 retimed by the editor (overlay now 49334–49926, cut at 49585; BG tail in at nest 956). BG zoom was off 1.34%; re-keyed with `14_bg_zoom.jsx {"nest":"Background Plate - L3 20","stackStart":49275,"bgTrack":9,"zoomFrom":125,"zoomTo":100,"zoomFrames":1399}` (125 → 120.91 → 114.81); `15` = 0.0000. Seam 49577/49593 rendered smooth. stackStart = first BG piece start − 81.
- 2026-12-07 — L3 music bed: the editor's A2 song (`~/Movies/2026-12-03 15-18-09.mov`, same file as L2: md5 match, so L2's --start 4.365 / --join 427.0 reused) looped to `04_MX/2026-12-03 15-18-09_LOOP_L03.wav` (2756.09 s, joins every 422.6 s) and placed on A2 140–66220 (end = last V1 frame; no end-tag yet) with `68_place_music_bed.jsx {track:2, replaceAt:140}`. Level 0.0132 copied. Checked with `67`: head silent until the song's first sound, join 1 steady (−42 to −49 dB), end fades to silence at 66220. Bed written to TARS (not ~/Movies) for portability.
- 2026-12-07 — L3 37:18 freedom of faith: V4 53724–53961 Walley *Whitefield Preaching* (to the start of the L3 23 text nest). **The V5/V6 source stack at 4101 is gone** (the editor moved the Monamy at 2:50), so `stack_paste.py` failed with "expected one clip per track at 4101". Used the neighbouring stack instead: `SRC_LEN=207 stack_paste.py 53517 …` (any existing V4/V5/V6 stack works; SRC_LEN = its length). Rendered 53720/53840 OK. Noted for the editor: the L3 23 card is only readable from about 37:36, after he has read that line (37:17–37:32).
- 2026-12-07 — L3 39:23:19: three stills between L3 24 and L3 25 (V4 56583–56738–56812–57047; see the picks file). V5/V6 pasted from the 53517 stack (`SRC_LEN=207`). Rendered 56660, 56775 and 56930 OK. Syllable-weighted interpolation within a transcript segment (not characters) matched the pauses within about 7 frames.
- 2026-12-07 — L3 39:23 revised per the editor: no documents (Magna Carta engraving removed) and no portraits of sitters a novice wouldn't know (Gisze removed). V4 56812–57047 is now the van Minderhout Leghorn harbour, placed with `63` over the existing V5/V6. Rendered 56930 OK. Rule saved to memory as "visually actionable images".
- 2026-12-07 — L3 39:36: a third still is added after the harbour, running under the L3 25 card fade-in (V4 57047–57276, about 229 frames like the editor's Whitefield still). V5/V6 pasted with `stack_paste.py 53517` (`SRC_LEN=207`). Rendered 57060 OK. Pattern: when the editor says "tack it on through the transition", start the still at the card's text start and match the length of the editor's earlier under-fade still.
- 2026-12-07 — L3 39:34: the third still was swapped to Cleveley *Launching at Deptford* (V4 57001–57276). Gotcha: the editor had moved the cut from 57047 to 57001, so `rm_v4` at the old start said "no clip". Always list V4 with `v4range` before removing or placing in a range the editor has been watching. Rendered 57030 OK.
- 2026-12-07 — L3 39:26: the second still was swapped from van Minderhout (Livorno) to the Artvee Tower of London Thames view (V4 56812–57001); the editor wanted England, not Italy. Rendered 56900 OK. This confirms the match-the-place rule even for a "foreign traders" line: show them arriving in England.
- 2026-12-07 — L3 40:15: two stills swapped for the editor's burning-ship downloads, and the second runs through the L3 26 fade-in to 58442 to hide the jump cuts at 58166/58204. V5/V6 were extended by setting `clip.end` (`scripts/helpers/extend56.jsx {seq,start,end,tracks}`) instead of a new paste, which needs no hands-off. When the V7 zoom crops what matters, re-place with a posY shifted toward it (here 0.335 for the shore figures). Rendered 57920, 58120, 58300 and 58420 OK.
- 2026-12-07 — L3 40:15: Theophilus/Theodora print added at V4 57813–57902 and the first burning ship moved to 57902. V5/V6 split with `nestops.jsx` razor ops (`seq` = the lecture sequence), which needs no paste. For a low-res print with a caption, crop to 16:9 with `sips -c H W --cropOffset y x` into the archival folder (Commons name + `_crop16x9`) before placing. Rendered 57860 and 57960 OK.
- 2026-12-07 — L3 44:49: Royer *Germanicus* added at V4 64533–64749 to cover jump cuts at 64553/64666. The still starts about 18 frames before the first jump cut so its blend is complete by the cut. V5/V6 pasted from 53517. Rendered 64560 OK.
- 2026-12-07 — L3 45:34: Christy *Signing of the Constitution* added at V4 65615–65888 over the outro to cover three jump cuts. Check `v4names.jsx` for repeats of iconic founding images (Trumbull is at 28:23). V5/V6 pasted from 53517. Rendered 65700 OK.
- 2026-12-07 — L3 45:34 revised: the outro still is split into two (Bierstadt 65615–65769, then Christy 65769–65888) because of the two-images-per-section rule. Check that rule for every new art section before reporting; a single still that only covers jump cuts still counts as a section. V5/V6 split with `nestops` razor. Rendered 65690 and 65830 OK.
- 2026-12-07 — L3 45:34 revised again: for an outro about "the intellectual foundation… what the founders achieved", show the founders doing the thinking (Ferris), then the result (Washington's inauguration). Not a landscape or a crowd signing. Portrait-shaped sources: crop 16:9 with real headroom above the tallest head, because `over` 1.08 eats about 4% top and bottom.
- 2026-12-07 — L3 43:31: a science picture over constitution talk read as random to the editor. Check every still against the words under it, not the paragraph theme. Moved the Air Pump onto "rise of science" and added a Montesquieu portrait ON his name. New helper: `scripts/helpers/extstart.jsx {seq,start,newStart,tracks}` trims a clip's start edge earlier (pair with `extend56.jsx` for the end).
- 2026-12-07 — `stack_paste.py` failure mode: "Menu item disabled: Paste" while macOS lists no Premiere windows means Premiere is minimised, on another desktop or behind a dialog, so Copy never reached the timeline. Ask the editor to bring Premiere forward and click the timeline, or to paste V5/V6 by hand.
- 2026-12-07 — L3 43:28: Air Pump replaced by the editor's Artvee London Bridge commerce scene (V4 62584–62739); the existing V5/V6 were kept. Rendered 62660 OK.
- 2026-12-07 — L3 new music: the editor's A4 song `~/Movies/2026-12-07 12-30-27.mov` (a different song, so it was measured: first sound 4.02 s, closing phrase from about 421 s, gone by about 427 s, `--join 425.0`). Bed `04_MX/2026-12-07 12-30-27_LOOP_L03_v2.wav` (2741.4 s, joins every 420.98 s) on A5 343–66070, fading out under the end tag's fade-in (65500–66071). Checked with `67`: join 1 at about 10540 is smooth (−57 → −45 dB, no gap), and the bed fades to silence at 66070. `68` fixed: it used to refuse (after removing the editor's clip, losing its level) whenever the track held other clips. It now checks for overlap first and takes `end` and `level`. Gotcha: the editor moved the bed from A4 to A5 mid-check, which made the `67` renders of A4 silent, so re-list the tracks before trusting a silent render.
- 2026-12-07 — New process: cut images on music hits (`tools/audio/hits.py`). L3 first pass: 160 V4 cut points, 12 within 12 frames of a downbeat, 10 worth suggesting; 2 dropped because they'd uncover V1 jump cuts.
- 2026-12-07 — L3: all 10 music-hit cut moves applied with `71_move_cut.jsx` (V4–V7 together) and marked with green "Music hit" sequence markers for the editor's review. Rendered 58040/58044 OK.
- 2026-12-07 — `43_sequence_markers.jsx` gained `prefix`: with `del:true` it deletes only markers whose name starts with the prefix. Used to clear the 10 "Music hit" markers after the editor approved the moves.
- 2026-12-07 — New process: image attributions doc (`tools/art/prproj_images.py`, Artvee ID search). Wrote `10_Credits/HOC_MON01_L02_L03_image_attributions.md` + `.csv` (201 images).
- 2026-12-07 — New process: fresh kit for a new course or editor (`~/Desktop/Claude Lecture Kit/`), with a generic CLAUDE.md (house rules from memory), a README capabilities table, Books/transcripts READMEs and `GETTING STARTED/Getting Started with Claude.pdf`.
- 2026-12-07 — Kit: added the "install the MCP Bridge" keyword to CLAUDE.md (adobe-premiere-pro-mcp via npm, `--install-cep`, `--doctor`, `claude mcp add`), plus setup steps 7–9, a cheat-sheet row and a troubleshooting row in the guide PDF.
- 2026-12-07 — Kit: merged the README into the guide PDF, which is now the one editor guide (7 pages). New in it: a folders table, the Command Line Tools note and a "Premiere?" column in the cheat sheet. The README is now a short pointer to the PDF with a quick start.
- 2026-12-07 — Kit: the editor renamed `docs/` to `GETTING STARTED/` (green Finder tag). Updated the README link, CLAUDE.md, the guide's folder table and this file's kit steps, and re-rendered the PDF.
- 2026-12-07 — L01: removed Colorista V from the 30 V11 background plates (the editor used Edit > Remove Attributes on all of them at once) to swap in Lumetri. **Gotcha:** an unlicensed Red Giant plugin draws a full-frame "RED GIANT IS UNLICENSED" warning whatever its settings, so Colorista Strength 0 (new `scripts/72_fx_param_all.jsx`) does not clear it. Neither ExtendScript nor the MCP Bridge can switch an effect's fx toggle; the options are Remove Attributes (fast, all clips) or clicking fx per clip. Colorista's only active setting was Saturation 10. New read-only helpers: `fxprobe`, `fxparams`.
- 2026-12-07 — New process: merge two overlays into one with a card change (L1 11 + 12 → `Text - L1 11-12`). New `73_remove_range.jsx`, `helpers/itempath.jsx`. `28_prepare_card`/`29_shift_text` now use the clip under the frame (a razored card is two clips; before this fix, `29` shifted the wrong piece 4× and the paste loop reported PLACEMENT OFF); `paste_all.py` passes `at`.
- 2026-12-07 — L1 11-12: card change moved 168 f earlier into his interjection (pause 15991–16014); card 2 sharp at 16060. Rule: card changes go at a natural pause in the commentary between the quotes.
- 2026-12-07 — L1: before rebuilding every quote overlay, the editor asked for a backup: `scripts/76_duplicate_sequence.jsx {src, name}` duplicated ROUGH-CUT_1.1 as **ROUGH-CUT_1.2** (filed with `helpers/movebin.jsx` in 01_Sequences / 02_ROUGH-CUT); the rebuild works in 1.2 and `config/lecture_L1.json` now points at it. Nests are shared between the two, so the rebuild only ever makes NEW nests ("Text - L1 ## R") and changes timeline clips in 1.2. New: `runner/rebuild_overlay.py` (spec `quotes/L1_rebuild.json`), `74_select_range.jsx`, `75_fit_edges.jsx`, nestops op `end`, `73` name filter. **Ask for a sequence backup before any lecture-wide rebuild.**
- 2026-12-07 — L1 rebuild started in ROUGH-CUT_1.2: 03, 04, 05 rebuilt from the sample with `runner/rebuild_overlay.py`. Fixed: head trims by razor (setting start moves clips), placement check, reopen lecture before copy, reuse existing nest. L1 05 re-pasted with the editor's hand line breaks.
- 2026-12-07 — New process: fresh overlay plan from transcript + book (`quotes/scan_reading.py`, `quotes/plan_fresh.py`). L1: 46 cards / 24 overlays for the editor to proofread.
- 2026-12-07 — L1: the editor's camera edits in 1.2 shifted the dialogue (A1 compared with `helpers/a1sig.jsx`): −10 f from 16725, −3 f from 25735. `plan_fresh.py` now reads `quotes/L<n>_fresh_shifts.json` [[from, delta]] so no new transcript is needed for small trims.
- 2026-12-08 — L1 S01: one-card text slide (Caleb 021, 3:17) built from the long template; `card_layout_long5` now has a one-card branch.
- 2026-12-08 — L1 F01: plate stopped zooming at 5:48; `78_bg_continue.jsx` gained `span` to stretch the zoom over overlays longer than the nest's zoom.
- 2026-12-08 — L1 F01: plate edge showed at the end of the stretched zoom; 78 gained `zFrom`/`zTo`; F01 re-keyed 135 → 112.
- 2026-12-08 — L1 F02: second stack's plate swapped L1 5 → L1 7; new `80_bg_lead_in.jsx`; `78` gained `firstStart` (scales down; avoid on swapped plates).
- 2026-12-08 — L1 music: the editor's 7 A3 copies were replaced by one looped bed (`strong but fragile_LOOP_L01.wav`, 731–55266, beat-grid join); new `81_remove_audio_range.jsx`. Music-hit pass: 88 image edges, 9 within ±12 f of a downbeat, 2 moved (23625 +10, 53349 −10, green markers). The camera-cut rule was corrected.
- 2026-12-08 — L1: the text-scaling first Scale key was 100 on 48 clips; set to 125 to match the editor's fixed template (new `82_text_scale_first_key.jsx`).
- 2026-12-08 — L1 F07: shrink cut rolled 24150 → 24220 (it fell inside the IN animation, so it popped); 78 re-run.
- 2026-12-08 — L1 F09: the editor moved it (it now racks in from the image at 25739); `78` re-run, so the middle cut 26124 measures 1.17, the same as neighbouring frames (it was 5.58).
- 2026-12-08 — L1 backgrounds: each F overlay has its own plate nest with a quote-matched Roman image (`tools/art/bg_plan_L1.json`, `tools/art/bg_l1.py`, new `83_plate_nest_for_overlay.jsx`). Replace With Clip in-point gotcha: nests extended to 6000 instead of slipping.
- 2026-12-08 — L1 19:22–19:44 (27911–28431, between F10 and F11): V4 *Uprising of the plebeians* engraving (wiki, scale 231, posY 0.576 to drop the top text bleed) for "tension between the patricians and the people", cut at 28091 on "Let's have a foreign war" to Poynter's *Catapulta* (Romans besieging Carthage, scale 290, posY 0.42). V5/V6 pasted from the 25399 pair (`stack_paste.py 25399 … 27911 28091`, SRC_LEN=340). V1 left on. Note: F11's plate racks in slowly, so the still shows until about 28400.
- 2026-12-08 — **Line breaks (editor, L1 F13):** "it doesnt strictly always have to taper its about what looks good and makes sense for the reading of the passage". Card 2 (26b) went from 6 stacked lines to 4 sense-broken lines (1816/2237/1869/2030 est px), re-pasted with `PASTE_LIST=L1_paste_F13_card2.json PASTE_TRIES=1 runner/paste_all.py` (PASTE_TRIES=1 so it fails instead of re-breaking narrower). Bottom line top is 1052. The disabled layers stayed disabled. Nest frames 700/1100/1990 rendered OK. `L1_fresh_breaks.json` updated. The editor had already re-broken a few other cards by hand; the rest were not swept.
- 2026-12-08 — L1 F15 (editor: "nuts"): card 28 went from 6 lines ("perfecting / it." and "says / Vegetius") to 5 sense-broken lines (2126/1453/1688/1819/1999 est px). A 4-line version needed about 2,600 px. Pasted with `L1_paste_F15.json` (PASTE_TRIES=1). Rendered 300/1100/1990 OK; disabled layers unchanged. Editor fixed F14 by hand from Caleb's notes, so it was not touched.
- 2026-12-08 — **L1 F15 re-done by the editor (the lesson):** 4 lines, est px 2126/2587/2399/1999 (rendered middle line about 2,640 px wide). Line 2 ends on "into", and line 3 runs across the sentence break ("perfecting it. It was…"). So **4 lines beats perfect phrase breaks**: a wide middle line up to about 2,600 est px is fine (barrel shape), and lines may cross a sentence. Go to 5 lines only when 4 can't fit under about 2,650. The editor's version is recorded in `L1_fresh_breaks.json`.
- 2026-12-08 — **L1 F18 + F19 merged into 'Text - L1 F18-19'** (editor: the "We no longer have the right idea" card came on far too late). Cause: the plan matched card 32a to its second half ("A man who applies himself…", 42540). He says the first line at about 42115, then talks for 17 s. Merged overlay: 40893–43555 (exit kept), long5, plate `Background Plate - L1 F18` (Castel Sant'Angelo; F19's own plate nest is no longer used), 5 cards, changes 41745 / 42100 (pause 42079–42087) / 42690 (pause 42690–42702) / 43035. 32a re-broken to 4 lines and 33 to 5 (4 lines would be about 2,800 px). Spec `quotes/L1_merge_F18-19.json`. Then `78` (span 2951, 135→112) and V10 edges snapped back to the old cuts 40635 / 43869 (`79`); V10 Position was already 0.5/0.5. Hold-cut seams 0.5. The old F18/F19 nests stay in the bin. Gotchas are logged in the long-template section.
- 2026-12-08 — **L1 F21 (31:52) back to ONE card** (editor: "why are we splitting the quote… it will fit on 4 lines like I had it; all Caleb asked was to move the and down a line", note 107). The fresh plan had split quote 35 into 35a/35b. Fix, in place: in 'Text - L1 F21' disable both V4 pieces, move V6 439 → 0 and end it at 2000 (the one-card layout), then paste the editor's exact 4 lines from the old 'Text - L1 28' (`quotes/L1_paste_F21_one.json`). Re-disable V4/V5 after the paste. Rendered rack-in 45720/45800, hold 46000 and seam 46114/46115 (0.59). **Lesson: when rebuilding, start from the editor's on-screen card (render the old nest) and apply the note literally. Don't re-plan the split or the breaks.**
- 2026-12-08 — **L1 F22 back to the editor's TWO cards** (old Text 29; Caleb 111: "It also" to line 4, "and" to the last line; the editor: "you dont need to line break on every comma"). Card 1 (quote 36) is 5 lines: "…It also produced a good army, everyone having an equal, / and very great, interest in defending his country." Card 2 (37) is the editor's 3 lines. In-nest: V5 middle card disabled; V4 held to the 37 change (fade 803–897 against V6 828–962). Card 1 is centred where the editor's was (rows 524–1092; Caleb 112 "move text block up slightly"). **Gotchas:** (1) the editor's Program Monitor **rulers + guides** make `paste_all` fail ("No black video area found"); turn them off with View > Show Rulers / Show Guides, then back on afterwards. (2) A razored card's first piece wouldn't take the paste (the click hit the V8 citation). Instead, remove piece 1 (`73`) and extend piece 2's head to 0 with `79` (head op keeps keys; in 86382 → 85904). Nest frames match the timeline (V13 in 0). Seam 47826/47827 0.7.
- 2026-12-08 — L1 F23 retimed by the editor (now 48314–49222, hold cut 48883). Checked every layer across the cut: V10–V14 all jump 987 nest frames inside the static hold. The plate zoom was keyed for the old length, so `78` was re-run with span 886, zFrom 127.83 (112 + 25/1399 × span), zTo 112, firstStart 48336. Seam 48882/48883 = 1.02, the same as the neighbouring frames. V10 ends on the 49304 camera cut and abuts F22's V10 at 48147 (holds 125, no pop).
- 2026-12-08 — L1 F22 card 1 moved down 60 px to the house rule (editor: "move the quote down to the center line like the rule states"): the bottom line's top is now row 1052, the same as card 2. I had raised it for Caleb 112 by matching the old Text 29 position; the rule wins over that. **Keep cards on the 1052 rule unless the editor says otherwise.**
- 2026-12-08 — L1 F24 retimed by the editor (hold cut 50779; every layer jumps 982 f inside the hold). `78` re-run with span 891, zFrom 127.92 → 112; seam 0.75. Also found a camera pop at 51283: V10 text scaling ended mid-shot (125 → 100, frame diff 35). Its tail was moved to the 51241 camera cut with `79` (last key 50955); now 2.3. **After an editor retime, also check the V10 tail and head against V1 cuts.**
- 2026-12-08 — L1 37:17 (V4 53581–53873; editor: "a better picture of a Roman army"): the peasant-house reconstruction was swapped for Lionel Royer's *Vercingetorix Throwing down His Weapons at the Feet of Julius Caesar* (1899, colour copy on Commons 2204×1469, PD; the CC0 BnF file is a mounted b/w print). It shows the legion with eagles and standards, for "that civilian soldier who felt that in fighting for Rome…". Scale 189, posY 0.55. Removed the house clip (`73`, name filter); its item stays in the bin. The V5/V6 pair already covered the range. Mango label. Also downloaded: Platzer *Manius Curius Dentatus and the Samnite Ambassadors* (spare: farmer-general at home with his family, refusing Samnite gold).
- 2026-12-08 — L1 37:17 again (editor: "not of like the emperor but of the soldiers themselves being the subject"): Royer removed from the timeline (item stays in the bin) and replaced with Poynter's *Faithful unto Death* (1865, Google Art Project, 3029×4665, PD): one legionary at his post. Portrait painting, so scale 137 crops to a helmet-to-belt band, posY 1.25 (|y−0.5| limit 0.98 at this scale). Rejected: Milvian Bridge detail (centred on Constantine), Trumbull *Cannae* (hazy), de la Corte siege (978 px, commanders), Mantegna *Triumphs* (busy, ~1,730 px squares). **Editor preference: rank-and-file soldiers as the subject, not emperors or generals.**
- 2026-12-08 — L1: at the editor's request, all 42 sequence markers on ROUGH-CUT_1.2 were deleted (including their notes "DX flub", "trippy DX", "End of a section" and my "Music hit" markers). New `scripts/84_delete_sequence_markers.jsx {seq, dryRun}`; clip markers are untouched. The record from before the delete is in `inspection/L1_markers_before_delete_2026-12-08.json` (from `44`), so they can be re-made if needed.
- 2026-12-08 — L1 6:05 (V4 8687–8951, editor: "why did we use the image at 6:05"). The Piranesi Pantheon/Campus Martius view had been a filler for Caleb 029, with no link to the words. It was replaced by Mantegna's *Triumphs of Caesar* 3, *The Bearers of Trophies and Bullion* (Royal Collection RCIN 403960, Commons 1731×1650, PD; scale 240) for "…without commerce and almost without arts, pillage was the only means…": the F01 quote fades out onto soldiers carrying spoils. The editor's V5/V6/V7 ZOOM stay. The Piranesi item stays in the bin. The MET/BM engravings of the same series are higher resolution but black and white.
- 2026-12-08 — L1 F02 second stack (editor: "feels a bit behind his dialogue as he's reading during the fade"): he starts 9a ("To obtain citizens…") at about 10143 and 9b ("Amid great rejoicing…") at about 10374, but the cards were fully on at 10193 / 10466. The V13+V14 piece 10105–10547 was slipped +50 (in 1073 → 1123, nestops `in`; the box's own keys are static 100 there), so both cards come 50 f earlier. 80 f was tried and rejected: 9a then faded before his last words. Plate, border and V10 untouched. Seam 10546/10547 = 1.23. **Limit:** 9a → 9b is read straight through, but the template's card change leaves about 1.5 s with neither card fully on (9a out about 10260–10350, 9b wipe ends about 10416). Shortening that needs in-nest clip moves (V6 earlier / V9 fade later).
- 2026-12-08 — Kit published as the **lecture-kit** plugin in the team marketplace (`tgdistantmoon/claude-marketplace`, `plugins/lecture-kit`; `/lecture-kit:setup` copies the kit into a course folder, `/lecture-kit:update` refreshes its tools). Guide PDF (9 pages) updated: marketplace install, ExtendScript Debugger, PlayerDebugMode explained with the Terminal fallback, Automation permission, "open the kit folder in VS Code first" box, a "Templates: build one by hand, Claude copies it" section, a setup checklist, new cheat-sheet and troubleshooting rows. "Start here" updated to match. Pushed as commit 1bf21b0 on main.
- 2026-12-08 — New process: apply a client notes pass unattended (L2, Caleb's 116 notes, in HOC_MON01_L02_ROUGH-CUT_1.2). New scripts 85 (swap still), 86 (shift overlay in/out, no key edits), 87 (tidy root bins), 88 (place nest/lower third), 89 (still scale/position), 90 (slip a piece), 91 (fix/re-key plate zoom; replaces 14 on L2 plates after 14 doubled the zoom on 6 overlays), 92 (plate Lumetri temperature). Topaz Gigapixel GUI upscales, lower thirds imported from L1 with importSequences.
- 2026-12-09 — L2 follow-ups from the editor's answers: 105/106 WWII image now Alex Colville, *Infantry, near Nijmegen, Holland* (CWM, PD; scale 66, pos .5/.58), a 1700s alternative (Philippoteaux, *Fontenoy 1745*, Topaz 2x) staged in `06_Archival/L02/wiki`; 031 L2 09 out +143 (v9End 12893); new `Lower Third Left - Harrington` (copy of monte, name/dates pasted) on V8 41292–41450, portrait reframed (scale 195, pos .6/.88); first **list overlay** (044) built from L2 09 — new process above, new scripts 93 (move nest clip), 94 (trim clip head keeping content), 95 (select a stack range for copy).
