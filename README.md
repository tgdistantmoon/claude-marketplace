# Distant Moon — Claude Code marketplace

Our team's Claude Code plugins. Install once per computer; updates arrive automatically.

| Plugin | What it does |
|---|---|
| **adobe-bridges** | Lets Claude control Photoshop, Premiere Pro and After Effects. Needed by the other plugins. |
| **book-plates** | Prints images onto filmed book pages for course B-roll (B-Roll master, selects, compositing, Premiere placement). |
| **lecture-kit** | Lecture edits in Premiere: quote text overlays from the source books, archival images, music bed, image attributions. Guide: `plugins/lecture-kit/kit/GETTING STARTED/`. |

## Install (once per computer)
1. Make sure you can see this repo on GitHub in your browser (ask to be added if not), and that GitHub is signed in on your Mac.
   The easy way: install GitHub Desktop and sign in, or run `gh auth login` in Terminal.
2. In VS Code, open the Claude panel and type **`/plugins`**.
3. **Marketplaces** tab → add `tgdistantmoon/claude-marketplace` (or in Terminal: `claude plugin marketplace add tgdistantmoon/claude-marketplace`).
4. **Plugins** tab → **book-plates** → **Install** → "Install for you" (adobe-bridges comes with it).
5. Type **`/adobe-bridges:setup`**. Claude checks Photoshop and Premiere and walks you through anything missing (the Premiere panel,
   a macOS permission).

## Use it on a course
- **New course:** make a folder for it (e.g. `<course>/Book Plates`), open it in VS Code (File > Open Folder…), type **`/book-plates:setup`**
  and answer the questions. Anyone who opens that folder later can run the commands.
- **Existing course:** just open its book-plates folder in VS Code.

| Command | What it does |
|---|---|
| `/book-plates:setup` | Course settings (VFX folder, Premiere projects); checks this computer |
| `/book-plates:broll-master` | Turns the book-shot stringout into the plate library |
| `/book-plates:selects-and-comp <sequence> <image track> <book track>` | Picks a book shot for every image in an edit and comps them all |
| `/book-plates:comp-timeline <sequence> <book track> <image track>` | Comps the images under the book shots already on the timeline |
| `/book-plates:comp-open-psds` | Comps the plate PSDs open in Photoshop |
| `/adobe-bridges:setup` | Fixes the connection when an Adobe app stops responding to Claude |

Example: `/book-plates:selects-and-comp HOC_NAR01_L10_PIC-LOCK_1.0 V9 V10`

### Lecture kit
Install **lecture-kit** from the Plugins tab, make an empty folder for the course, open it in VS Code (File > Open Folder…) and type
**`/lecture-kit:setup`**. Claude copies the kit in and sets up the Mac. Always open that folder in VS Code before working. Then say
**"start the lecture"**. `/lecture-kit:update` brings an older course folder up to date. The editor guide is
`GETTING STARTED/Getting Started with Claude.pdf` inside the course folder.

## Changing a plugin (maintainers)
1. Edit the files under `plugins/<name>/`.
2. Bump `version` in `plugins/<name>/.claude-plugin/plugin.json` (teammates only get changes when the version goes up).
3. Check: `claude plugin validate plugins/<name>` (and `claude plugin validate .` for the marketplace).
4. Commit and push. Teammates' Claude picks it up on its next start (or `/plugins` → update).

General lessons learned go into the plugin (e.g. `plugins/book-plates/reference/gotchas.md`); course facts go into that course's
`COURSE_LOG.md`, which lives in the course folder, not here.
