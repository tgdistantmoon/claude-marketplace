# Photoshop bridge and ExtendScript notes

## Setup
- Run code with `ps-run file.jsx` or `ps-run -e 'code'` (`<adobe-bridges>/servers/photoshop/cli.js`).
- **No Photoshop-side panel.** Scripts go through AppleScript `tell application "Adobe Photoshop 20XX" to do javascript ...`
  (`src/bridge.js`). It targets the newest *running* Photoshop (never launches one); override with env `PHOTOSHOP_APP`.
  First use may trigger a macOS Automation permission prompt (System Settings > Privacy & Security > Automation).
- User code is written to a temp file; the wrapper loads `src/host.jsx` (JSON serializer + `__mcp.run`) and `$.evalFile`s it.
  Edits to `host.jsx` take effect immediately (nothing to install/reload).
- From Bash: `ps-run file.jsx` or `ps-run -e 'code'` . Env: `PS_UNDO="name"`, `PS_TIMEOUT=secs`.

## Photoshop ExtendScript notes
- Operate on `app.activeDocument`; error if `app.documents.length === 0` (same rule as AE's active comp).
- `app.displayDialogs` is forced to `DialogModes.NO` during a run (a modal dialog would hang the AppleScript call).
- `undoName` wraps the script in `activeDocument.suspendHistory` → one History state.
- Sizes/bounds are `UnitValue`s (serializer returns `.value`); set `app.preferences.rulerUnits = Units.PIXELS` and restore it.
- No built-in JSON (ES3). For things the DOM lacks, use Action Manager (`executeAction`, `charIDToTypeID`/`stringIDToTypeID`).
