# book-plates

Prints images onto filmed book pages for course B-roll (Premiere Pro + Photoshop). Needs **adobe-bridges** (installed with it).

- `/book-plates:setup` – set up a course folder (writes `book-plates.json`, `COURSE_LOG.md`, `CLAUDE.md`, `.claude/settings.json`)
- `/book-plates:broll-master` – book-shot stringout → nests, TIFF plates, blank-page PSDs, B-Roll - Organized, Selects L01
- `/book-plates:selects-and-comp <seq> <image track> <book track>` – pick a book shot per image, place, comp
- `/book-plates:comp-timeline <seq> <book track> <image track>` – comp the images under the book shots on the timeline
- `/book-plates:comp-open-psds` – comp the plate PSDs open in Photoshop

Rules: `reference/rules.md`. Per-document workflow: `reference/plate-workflow.md`. Lessons learned: `reference/gotchas.md`.
Scripts: `scripts/` (see `reference/tools.md`). Course paths are never hard-coded: every script reads the course folder's `book-plates.json`.
