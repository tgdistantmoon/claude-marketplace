---
name: setup
description: "Put the Claude Lecture Kit (quote text overlays, archival images, music bed, attributions for Premiere Pro lecture edits) into a course folder and set up this Mac: runner panel, Adobe debug mode, permissions, ExtendScript Debugger, MCP Bridge. Run in an empty course folder, or in an existing kit folder to re-check the Mac."
argument-hint: "[course folder]"
---

# Lecture kit setup

Arguments (optional): $ARGUMENTS

The kit lives in `${CLAUDE_PLUGIN_ROOT}/kit/`. The **course folder** is the folder open in VS Code (the current working directory) unless
the user names another. The user is an editor and may not be technical: explain in plain words, one step at a time.

## 1. Pick the folder
- If it already has `runner/run_in_premiere.sh`, `PROCESSES.md` and `scripts/`, it is a kit folder: skip to step 3 (and mention
  `/lecture-kit:update` if `.lecture-kit-version` differs from `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`'s version).
- If it looks wrong (the home folder, a whole drive, a Premiere project folder full of media, a code repo), stop and ask the user to make
  an empty folder for the course (e.g. `<course>/03_VFX/Text Overlays`) and open it with **File → Open Folder…**.

## 2. Copy the kit in
- Never overwrite: `rsync -a --ignore-existing "${CLAUDE_PLUGIN_ROOT}/kit/" ./`, then
  `mkdir -p config inspection Books transcripts` and `chmod +x runner/*.sh quotes/*.sh setup/*.sh`.
- Write the plugin version into `.lecture-kit-version`.
- If a `CLAUDE.md` was already there, rsync kept it: show the user the kit's `CLAUDE.md` keywords and house rules and ask whether to append
  them under a `## Lecture kit` heading.

## 3. Set up this Mac
Read `./CLAUDE.md` and `./PROCESSES.md` → "Start here", then follow the **"set up"** keyword in `./CLAUDE.md` exactly
(`zsh setup/setup.sh`, permissions, restart Premiere, open Window → Extensions → "Claude Runner – <folder>", check with
`runner/run_in_premiere.sh scripts/41_count_sequences.jsx`). Also check, and give click-by-click steps for anything missing:
- **Adobe debug mode:** `defaults read com.adobe.CSXS.12 PlayerDebugMode` (and 9–14) must be 1. If setup.sh couldn't write it, give the user
  `for v in 9 10 11 12 13 14; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done` to paste in Terminal, then restart Premiere.
- **Permissions:** Accessibility, Screen Recording, and Automation (Allow VS Code to control System Events and Premiere Pro). Quit and
  reopen VS Code after granting.
- **ExtendScript Debugger** (VS Code extension `Adobe.extendscript-debug`): `code --list-extensions 2>/dev/null | grep -i extendscript`.
  If missing, tell them: Extensions panel → search "ExtendScript Debugger" → the one by Adobe → Install.
- **MCP Bridge:** follow the "install the MCP Bridge" keyword in `./CLAUDE.md` if the user wants it (Node.js, the CEP panel, restart).

## 4. Report
A short table: item | ready / needs action | what to do. Then point them to `GETTING STARTED/Getting Started with Claude.pdf`, remind them
to **open this folder in VS Code every time they work**, and list what to set up per lecture: transcript in `transcripts/`, books in
`Books/`, and the templates in the edit (sample overlay at the end, one styled attribution line per book, one still with its V5/V6 pair).
Then they say **"start the lecture"**.
