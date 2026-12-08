#!/bin/zsh
# setup/setup.sh — one-time setup of THIS project on THIS Mac (run when an editor says "set up").
#  1. finds the newest Premiere Pro
#  2. installs a runner panel made for this project ("Claude Runner – <project>") that watches a LOCAL queue
#     (~/Library/Application Support/ClaudeTextOverlays/<slug>/runner), so editors never share a queue
#  3. turns on Adobe's unsigned-extension setting (PlayerDebugMode) for CEP 9–14
#  4. checks macOS permissions for automation (Accessibility) and screenshots (Screen Recording)
#  5. prints exactly what the editor still has to do
setopt pipefail
source "${0:A:h:h}/runner/env.sh"
ok() { print -r -- "  ✅ $*"; }; warn() { print -r -- "  ⚠️  $*"; }; todo=()

print "== Text Overlays setup for: $PROJECT_DIR"

# 1. Premiere
APP=$(ls /Applications 2>/dev/null | grep -E '^Adobe Premiere Pro 20[0-9]{2}$' | sort | tail -n 1)
if [[ -z "$APP" ]]; then warn "Premiere Pro not found in /Applications"; todo+=("Install Adobe Premiere Pro"); else ok "Premiere: $APP"; fi

# 2. runner panel for this project
PANEL_NAME="Claude Runner – ${PROJECT_DIR:t}"
BUNDLE="com.claude.textoverlays.${SLUG:l}"; BUNDLE="${BUNDLE//[^a-z0-9.]/}"
EXT_DIR="$HOME/Library/Application Support/Adobe/CEP/extensions/claude-runner-$SLUG"
mkdir -p "$RUNNER_DIR/queue" "$RUNNER_DIR/running" "$RUNNER_DIR/done" "$EXT_DIR/CSXS" || { warn "could not create folders"; exit 1; }
python3 -I - "$PROJECT_DIR/runner-panel" "$EXT_DIR" "$RUNNER_DIR" "$PANEL_NAME" "$BUNDLE" <<'EOF'
import sys, json
from pathlib import Path
src, dst, root, name, bundle = sys.argv[1:6]
for rel in ("index.html", "CSXS/manifest.xml"):
    t = (Path(src) / rel).read_text(encoding="utf-8")
    t = t.replace("__ROOT__", root.replace("\\", "\\\\").replace('"', '\\"')).replace("__NAME__", name).replace("__BUNDLE__", bundle)
    (Path(dst) / rel).write_text(t, encoding="utf-8")
EOF
[[ $? -eq 0 ]] && ok "Runner panel installed: Window > Extensions > $PANEL_NAME" || { warn "panel install failed"; exit 1; }

# 3. unsigned extensions allowed
for v in 9 10 11 12 13 14; do defaults write "com.adobe.CSXS.$v" PlayerDebugMode 1 2>/dev/null; done
[[ "$(defaults read com.adobe.CSXS.12 PlayerDebugMode 2>/dev/null)" == "1" ]] && ok "Adobe unsigned-extension setting on" || { warn "could not set PlayerDebugMode"; todo+=("Run: for v in 9 10 11 12 13 14; do defaults write com.adobe.CSXS.\$v PlayerDebugMode 1; done"); }

# 4. machine settings
python3 -I -c 'import json,sys; json.dump({"premiere_app": sys.argv[1], "premiere_proc": sys.argv[1], "panel_name": sys.argv[2], "project_dir": sys.argv[3], "runner_dir": sys.argv[4]}, open(sys.argv[5],"w"), indent=1)' \
  "$APP" "$PANEL_NAME" "$PROJECT_DIR" "$RUNNER_DIR" "$STATE_DIR/machine.json" && ok "Machine settings: $STATE_DIR/machine.json"

# 5. permissions
if osascript -e 'tell application "System Events" to get name of first process' >/dev/null 2>&1; then ok "Accessibility (menu automation) granted"
else warn "Accessibility NOT granted"; todo+=("System Settings > Privacy & Security > Accessibility > turn on Visual Studio Code (then quit & reopen VS Code)"); fi
TMP="$STATE_DIR/screencheck.png"
if screencapture -x "$TMP" 2>/dev/null && [[ -s "$TMP" ]]; then ok "Screen Recording (screenshots) granted"; rm -f "$TMP"
else warn "Screen Recording NOT granted"; todo+=("System Settings > Privacy & Security > Screen Recording > turn on Visual Studio Code (then quit & reopen VS Code)"); fi

# 6. what's left
todo+=("Quit and reopen Premiere Pro, open your lecture project, then Window > Extensions > $PANEL_NAME (dock it and leave it open)")
print "\n== Still to do by hand:"; for i in {1..${#todo}}; do print -r -- "  $i. ${todo[$i]}"; done
print "\nThen tell Claude: \"start the lecture\" (it will read the transcript and books folders and find the sample overlay)."
