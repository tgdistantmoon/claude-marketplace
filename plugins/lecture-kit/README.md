# lecture-kit

The **Claude Lecture Kit** for Premiere Pro lecture edits. Claude finds every quote the professor reads, builds the quote overlays from
a sample overlay with the book's exact wording, lays in public-domain archival images with the paper/adjustment stack, loops the music
bed and writes the image attributions. The editor makes every creative call.

Install: `/plugin install lecture-kit --marketplace tgdistantmoon/claude-marketplace` (or `/plugins` → Plugins → lecture-kit).

- `/lecture-kit:setup`: in an **empty course folder** open in VS Code, copies the kit in and sets up this Mac (Claude Runner panel,
  Adobe debug mode, permissions, ExtendScript Debugger, MCP Bridge).
- `/lecture-kit:update`: refreshes an existing course folder's tools from the newest kit, keeping its lecture files.
- Then, in the kit folder: **"start the lecture"**, **"find sources"**, **"fix the markers"**, **"tidy up"** … (see the kit's `CLAUDE.md`).

Editor guide: `kit/GETTING STARTED/Getting Started with Claude.pdf`. Every process and gotcha: `kit/PROCESSES.md`.

Needs on each Mac: Premiere Pro 2025+, VS Code with Claude Code, macOS Command Line Tools (`python3`), the ExtendScript Debugger
VS Code extension, and (for the MCP Bridge) Node.js. Python standard library only, with no pip installs.

**Maintainers:** the kit's source is a working course folder. Copy changed files into `kit/` (never `inspection/`, run queues or a
course's `quotes/L*` lists), add a Changelog line to `kit/PROCESSES.md`, bump `version` in `.claude-plugin/plugin.json`, then push.
