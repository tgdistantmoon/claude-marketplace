# Claude Lecture Kit

Automates lecture edits in Premiere Pro for Hillsdale online courses. Claude can:
- build quote text overlays and fill them with the book's exact wording;
- place archival imagery (V4 stills with their paper/adjustment layers);
- loop a music bed and cut images on its beats;
- fix overlays the editor retimed;
- write the image attributions for the copyright directory.

Full details: `PROCESSES.md` (start with "Start here"). Editor guide: `README.md` and `GETTING STARTED/Getting Started with Claude.pdf`.

## Keywords (editors type these)

- **"set up"**: one-time setup of this kit on this Mac.
  1. Run `setup/setup.sh`. It installs a runner panel for this folder, turns on Adobe's unsigned-extension setting, and checks permissions.
  2. If a step is blocked (permission prompt or classifier), show the editor the exact command and let them run it.
  3. Tell them what's still manual: grant Accessibility and Screen Recording to VS Code (and Allow the Automation prompts), install Adobe's ExtendScript Debugger in VS Code, restart Premiere, and open Window > Extensions > "Claude Runner – <folder>".
  4. Confirm the panel is alive with `runner/run_in_premiere.sh scripts/41_count_sequences.jsx`.
- **"install the MCP Bridge"** (from https://github.com/hetpatel-11/adobe_premiere_pro_mcp): a second Premiere connection, used alongside the runner.
  1. It needs Node.js 20 or newer (`node -v`). If Node is missing, install the LTS from nodejs.org, or with Homebrew if it's present.
  2. Run `npm install -g adobe-premiere-pro-mcp`, then `premiere-pro-mcp --install-cep`. This installs the CEP panel and sets Adobe's debug setting.
  3. Run `premiere-pro-mcp --doctor`. Every check should pass.
  4. Register it with Claude Code. Check the syntax first with `claude mcp add --help`, then run `claude mcp add premiere-pro --scope user --env PREMIERE_MCP_TOOLSET=full --env PREMIERE_TEMP_DIR=/tmp/premiere-mcp-bridge -- premiere-pro-mcp`.
  5. Tell the editor what's still manual:
     - Restart Premiere.
     - Open Window > Extensions > "MCP Bridge (CEP)".
     - Set Temp Directory to `/tmp/premiere-mcp-bridge`, then Save Configuration > Start Bridge > Test Connection. If the panel doesn't appear: Preferences > Plugins > enable UXP developer mode, then restart Premiere.
     - Reopen VS Code.
  6. **"check the bridge"**: call `verify_premiere_connection` (no edits). Also run the `41` runner check.
  - If a step is blocked, show the editor the exact command.
- **"start the lecture"** (or "new lecture"). The lecture sequence must be open, along with the runner panel.
  1. Run `python3 setup/new_lecture.py`. It writes `config/lecture.json`: sequence, fps, sample overlay, transcript, books.
  2. Follow PROCESSES.md in order: find quotes → screen text from the book → quote sheet → build overlays → cards → hands-off paste → checks → review.
  3. Show the editor the quote list and the screen text **before** building. They proofread.
- **"find sources"**: no Premiere needed.
  1. Run `python3 quotes/sources.py cues` to spot reading and citing, and name every source.
  2. Get the texts: extract local PDFs (`quotes/extract_book.sh`) and fetch public-domain texts (`sources.py fetch`), never pirated copies.
  3. Run `sources.py match`.
  4. Show the editor the ✅/🔶/⚠ report.
- **"measure the template"**: use this when the sample overlay looks different from `templates/hoc_short_course.json`. Re-measure per PROCESSES.md "Measuring a new template" and save a new profile in `templates/`.
- **"fix the markers"**: the editor retimed overlays and left notes as sequence-marker names.
  1. List them with `scripts/44_markers_detail.jsx`.
  2. Re-key the BG zoom on every changed overlay (`14`), and check that `15` reads 0.0000.
  3. Fix text problems by rendering first. Never lengthen a hold piece past its clean range: razor and slip (`48`, `70`).
  4. Ask before deleting the markers.
- **"images"** / **"awkward cut at <timecode>"** / **"fill <timecode>–<timecode>"**: archival stills on V4. Follow PROCESSES.md and the image house rules below. Give a one-line why for every pick.
- **"loop the music"**: loop the editor's song into one bed WAV through the lecture (`tools/audio/loop_bed.py`, `scripts/68`). Crossfade it into the end tag if asked. Check by rendering the audio (`67`).
- **"cut on the music"**: find the hits in the bed (`tools/audio/hits.py`), suggest image cuts within ±12 frames, apply the ones the editor picks with `scripts/71_move_cut.jsx`, and mark them. Clear the marks afterwards (`43` with `prefix`).
- **"attributions"**: build the copyright-directory list of every archival image with its public-domain page (`tools/art/prproj_images.py`, Wikimedia API, Artvee ID search). Write it to the course's `10_Credits/` as .md and .csv.
- **"tidy up"**: run `scripts/39_close_other_sequences.jsx` with `{"keep":"<lecture sequence>"}` to close all nest tabs and leave the lecture timeline open.
- **"pop check"** (only when asked, at the end): list where the V9 text-scaling adjustment's edges fall mid-shot and pop. Report only.

New computer or new editor: read "Start here" at the top of `PROCESSES.md` first.

## Ground rules

- **Never touch the sample overlay** at the end of the edit; it is the template.
- **Never delete project items.** Disable leftover layers instead. Removing a timeline clip is fine; its project item stays.
- **Ask before re-pasting a card the editor styled by hand.**
- **Check the open project before every Premiere step.** `41_count_sequences.jsx` must list this lecture's sequences. If another project is open, stop and say so.
- **Hands off during menu automation and pasting.** Tell the editor before each automated run, and tell them when it's done. If they say they're working in Premiere or the browser, ask before taking over.
- **Verify by rendering real frames** (and audio), not only by reading clip data.
- **Remind the editor to save.** Check the .prproj modified time on disk when it matters (e.g. before reading it for attributions).

## House rules (from the editors' notes on HOC_MON01; keep them unless an editor changes them)

**Working with the editor**
- **Fix only what the editor names.** One changed overlay means fix and verify that one; no sweeps of every overlay unless asked.
- **Timecodes:** editors may write "00:21:17" meaning 0:21:17 frames-in, not 21 minutes. Check the timeline at that spot first.
- **The editor may change things while you work** (moving a clip, a track or a cut). Re-list the tracks before acting on old numbers, and before trusting a silent or odd render.
- **The editor owns:** the V7 ZOOM, the V9 text-scaling adjustment (camera punch and pop), the end tag and title music, and hand-styled cards.

**Quote cards**
- **Lines taper:** the top line is widest and each line is a little shorter, with the last line shortest. Keep lines to about 2,300 est. px max for space from the border, and use at most 6 lines. If a card can't taper, show the trade-off and let the editor choose.
- **Card switches only at punctuation** (comma, semicolon or full stop), never mid-sentence.
- **Text nests have keyed masks.** Retime by moving, razoring or slipping nest clips (script 70, `scripts/helpers/nestops.jsx`), never by editing keyframes.

**Archival images (V4)**
- **Sources:** public domain only, from Wikimedia Commons and Artvee.
  - Never use the editor's Artvee login or cookies. Artvee may block automated fetches; if so, give the editor an Artvee search link and they download the file.
  - Use the generic User-Agent "ArtResearchBot/1.0 (public-domain image research)".
  - Keep the original Commons file names.
- **What to use:** paintings first, then engravings, then maps. No photos, statues, political cartoons, caricatures or nudity; reject low necklines.
- **Images must be visually actionable for a beginner.**
  - No documents or charters.
  - No portraits of sitters viewers won't recognise; use portraits sparingly.
  - Prefer scenes that show plainly what he is saying.
- **Match each image to the words under it**, not the paragraph's theme. Match the era and place of the speech: modern talk gets modern-era art, and a named country gets art from that country.
- **Think why before picking.** Check subject, era, medium, quality and repetition, and give a one-line why for each pick in the report. Check repeats by looking at the pictures, not the file names.
- **At least two images per art section,** unless the section sits between two text overlays. A still added only to hide jump cuts still counts as a section.
- **Timing:** 8–12 s per still, cut on pauses. Cut ON the spoken name when the image shows what he names. A still that covers a jump cut should be fully faded in before the cut.
- **After placing a new V4 still, paste its V5 paper and V6 adjustment right away** (`runner/stack_paste.py`; say "hands off" first). V7 ZOOM is the editor's.
- New picks get label 7 (Mango) and go in the bin "L0# Archival (Claude)".

## Process documentation

- Whenever we create, change, or retire a process or workflow in this project, record it in `PROCESSES.md` using the template in that file. Do this in the same session, without being asked.
- Write steps so they can be repeated exactly: include commands, settings, file paths, and anything that tripped us up.
- When a process changes, update its existing entry rather than adding a duplicate, and add a line to the Changelog.
- When an editor gives a rule that should apply to every editor, add it to the House rules above (and say so).
