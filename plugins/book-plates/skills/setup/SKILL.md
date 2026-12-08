---
name: setup
description: "Set up (or re-check) a course folder as a book-plates project: confirms the course's VFX folder, Premiere projects and header rules with the user and writes book-plates.json, COURSE_LOG.md, CLAUDE.md and .claude/settings.json, so anyone opening the folder can run the book-plates commands."
argument-hint: "[course code or VFX folder]"
---

# Book-plates project setup

Arguments (optional): $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}` (templates in `${CLAUDE_PLUGIN_ROOT}/templates/`, config tool `${CLAUDE_PLUGIN_ROOT}/scripts/bpconf.py`).
The **project folder** is the folder open in VS Code (the current working directory) unless the user names another. It's usually a
small folder inside or next to the course folder, e.g. `<course>/Book Plates`. If the open folder looks wrong (the home folder, a whole
drive, a code repo), ask before writing. Only write inside the project folder during setup, never in the VFX root.
The user may not be technical: explain in plain words.

## 1. This computer
Run the adobe-bridges checks (`/adobe-bridges:setup`, or its steps from `${CLAUDE_PLUGIN_ROOT}/../adobe-bridges/skills/setup/SKILL.md` if
that path exists) for Photoshop and Premiere only. If `command -v pr-run` finds nothing, the adobe-bridges plugin isn't installed: tell the user to
type `/plugins`, open the distantmoon marketplace and install it (it normally installs with book-plates).
Use `pr-run -e 'var r=[];for(var i=0;i<app.projects.numProjects;i++)r.push(app.projects[i].name);r'` to see the open Premiere projects.

## 2. Course settings
If `book-plates.json` exists, show it (`python3 ${CLAUDE_PLUGIN_ROOT}/scripts/bpconf.py show`) and ask only what the user wants to change.
Otherwise pre-fill from what you can see (open Premiere projects, `$ARGUMENTS`, the folders around the project folder) and confirm
everything with the user in **one** round of questions:

| key | what | check |
|---|---|---|
| `course` | course code, e.g. `HOC_NAR01` | appears in project / sequence names |
| `courseName` | short title, e.g. `Narnia` | |
| `vfxRoot` | the folder with `BC_Psd/`, `BC_Plates/`, `BC_Exports/` (e.g. `…/03_VFX`) | must exist; **always confirm, never guess** |
| `masterProjectsDir` | the folder with the per-lesson `<COURSE>_Lxx_MASTER_*.prproj` files | must exist |
| `brollMasterProject` | name (or unique part) of the B-Roll master Premiere project | |
| `brollStringout` | sequence with every book shot on V1 (usually `B-Roll`) | |
| `bannedHeaders` | the course's generic titles never to use as page headers (rule 7) | e.g. `["Narnia Explained","Narnia Explored"]` |
| `photoshopApp` | only if several Photoshop versions are installed, e.g. `Adobe Photoshop 2026` | |

## 3. Write (never overwrite an existing file without showing the change and asking)
- `book-plates.json` (keys as in `templates/book-plates.json`, without `notes`).
- `COURSE_LOG.md` and `CLAUDE.md` from `templates/` (fill `{{course}}`, `{{courseName}}`) if missing. If a `CLAUDE.md` already exists,
  append the template's text under a `## Book plates` heading instead.
- `.claude/settings.json`: merge in the keys from `templates/settings.json` (keep any other keys). This makes the folder ask teammates
  to add the distantmoon marketplace and turns the plugins on for it.
- Run `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/bpconf.py check` and show the result.

## 4. Report
In plain words: what's ready, what the user still has to do, and the commands they can now run: `/book-plates:broll-master`,
`/book-plates:selects-and-comp`, `/book-plates:comp-timeline`, `/book-plates:comp-open-psds` (one line each).
