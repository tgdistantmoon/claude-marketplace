---
name: setup
description: "Check and fix this computer's connections to Photoshop, Premiere Pro and After Effects (bridge panels, macOS permissions, Node/Python), in plain language. Run once per computer, or whenever an Adobe app stops responding to Claude."
argument-hint: "[photoshop | premiere | after-effects]"
---

# Adobe bridges setup / check

Arguments (optional, limits the check to one app): $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}`. The commands `ps-run`, `pr-run`, `ae-run` are on PATH. The user may not be technical: report each
item as **ready** or **needs action**, and give any step they must do themselves as short click-by-click instructions. Notes per app:
`${CLAUDE_PLUGIN_ROOT}/reference/photoshop.md`, `premiere.md`, `after-effects.md`.

## Checks
1. **Node** `node -v` (18+). **Python** `python3 -c "import PIL, numpy"`; if missing, offer to run `python3 -m pip install --user pillow numpy`.
2. **Photoshop**: `ps-run -e 'app.version'`. Must be open. "Not running" → ask them to open it. An Automation/permission error → System
   Settings > Privacy & Security > Automation > allow VS Code (or Claude) to control Adobe Photoshop, then retry.
3. **Premiere Pro** (CEP panel "MCP Bridge"):
   - Installed if `~/Library/Application Support/Adobe/CEP/extensions/com.distantmoon.premiere-mcp-bridge/` exists, and current if it
     matches `${CLAUDE_PLUGIN_ROOT}/servers/premiere/panel/` (`diff -rq`). If missing or different, run
     `"${CLAUDE_PLUGIN_ROOT}/servers/premiere/install-panel.sh"` (user's own Library, no password).
   - Unsigned panels need `PlayerDebugMode` = 1: `defaults read com.adobe.CSXS.N PlayerDebugMode` for N = 9–12. If any isn't 1, explain,
     ask, then `defaults write com.adobe.CSXS.N PlayerDebugMode 1`.
   - After a first install: quit and reopen Premiere, then **Window > Extensions > MCP Bridge** (keep it open; docked is fine).
   - Test: `pr-run -e 'app.version'`.
4. **After Effects** (only if the user uses it or asked): the panel is installed if
   `/Applications/Adobe After Effects 20XX/Scripts/ScriptUI Panels/mcp-bridge-auto.jsx` exists for their AE version. Installing needs an admin
   password, so give the user the one line to paste in Terminal: `sudo node "${CLAUDE_PLUGIN_ROOT}/servers/after-effects/install-bridge.js"`,
   then restart AE and open **Window > mcp-bridge-auto.jsx** with Auto-run checked. Test: `ae-run -e 'app.version'`.
5. **MCP tools** (optional extras): if tools named `mcp__plugin_adobe-bridges_*` aren't available, the automatic npm install may have
   failed (no internet?). Everything else works without them; mention it only.

## Report
A short table: item | ready / needs action | what to do. End with which apps Claude can now control.
