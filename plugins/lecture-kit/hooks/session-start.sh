#!/bin/bash
# Tells Claude (via stdout) whether the open folder is a lecture-kit folder. Never fails the session.
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "${CLAUDE_PROJECT_DIR:-$PWD}" 2>/dev/null || exit 0
KV=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["version"])' "$ROOT/.claude-plugin/plugin.json" 2>/dev/null)
if [ -f runner/run_in_premiere.sh ] && [ -f PROCESSES.md ] && [ -d scripts ]; then
  HAVE=$(cat .lecture-kit-version 2>/dev/null || echo "unknown")
  echo "lecture-kit plugin: this folder is a Claude Lecture Kit folder (kit version $HAVE; plugin $KV). Its CLAUDE.md and PROCESSES.md are the instructions."
  [ "$HAVE" != "$KV" ] && echo "A newer kit is available: suggest /lecture-kit:update (keeps the course's lecture files)."
else
  echo "lecture-kit plugin is enabled, but the folder open in VS Code is not a kit folder. If the user wants to work on a lecture edit, they should open the course's kit folder (File > Open Folder) or run /lecture-kit:setup in a new, empty course folder."
fi
exit 0
