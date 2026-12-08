#!/bin/bash
# Tells Claude (via stdout) whether this folder is a configured book-plates project. Never fails the session.
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "${CLAUDE_PROJECT_DIR:-$PWD}" 2>/dev/null || exit 0
if CONF=$(python3 "$ROOT/scripts/bpconf.py" show 2>/dev/null); then
  echo "book-plates plugin: this folder is a configured project. Plugin root: $ROOT (ps-run / pr-run come from adobe-bridges, on PATH)."
  echo "$CONF" | head -40
  [ -f COURSE_LOG.md ] && echo "Course history (books/topics, past lessons, reuses): COURSE_LOG.md. Read it before any selects or compositing run."
  echo "Processes: /book-plates:broll-master, /book-plates:selects-and-comp, /book-plates:comp-timeline, /book-plates:comp-open-psds. Rules: $ROOT/reference/rules.md"
else
  echo "book-plates plugin is enabled but this folder has no book-plates.json. If the user wants to work on a course here, run /book-plates:setup."
fi
exit 0
