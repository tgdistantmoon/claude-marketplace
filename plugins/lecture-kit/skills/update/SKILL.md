---
name: update
description: "Bring an existing Claude Lecture Kit course folder up to the newest kit from the plugin: scripts, runner, quote tools, setup, templates and the guide PDF. Keeps the course's lecture files (quotes lists, config, Books, transcripts, inspection) and asks before changing CLAUDE.md or PROCESSES.md."
---

# Lecture kit update

The newest kit is `${CLAUDE_PLUGIN_ROOT}/kit/`; the course folder is the current working directory. It must already be a kit folder
(`runner/run_in_premiere.sh`, `PROCESSES.md`, `scripts/`); if not, tell the user to open the course's kit folder or run `/lecture-kit:setup`.

1. Preview: `rsync -ain --exclude CLAUDE.md --exclude PROCESSES.md --exclude 'quotes/L*' --exclude config/ --exclude Books/ --exclude transcripts/ --exclude inspection/ "${CLAUDE_PLUGIN_ROOT}/kit/" ./`.
   Summarise what changes in plain words (new scripts, changed tools). Files that exist only in the course folder are never deleted.
2. Ask, then run the same command without `-n`. `chmod +x runner/*.sh quotes/*.sh setup/*.sh`.
3. `CLAUDE.md` and `PROCESSES.md` hold this course's own learnings. `diff` them against the kit's; show the kit-side additions
   (new keywords, rules, processes, Changelog lines) and merge only what the user approves. Never drop the course's own lines.
4. If `runner-panel/` changed, re-run `zsh setup/setup.sh` and tell the user to restart Premiere and reopen the Claude Runner panel.
5. Write the plugin version (from `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`) to `.lecture-kit-version` and report what changed.
