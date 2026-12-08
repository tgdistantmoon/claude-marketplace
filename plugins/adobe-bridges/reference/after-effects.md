# After Effects bridge and ExtendScript notes

## RULE: scripts work on the active composition
Every script must operate on `app.project.activeItem` (check `instanceof CompItem`), never a hard-coded
comp name. Derive sizes/positions from `comp.width`, `comp.height`, `comp.duration`, etc. If no comp is
active, return an error string (and only `alert()` when not running through the bridge, i.e.
`typeof $.global.runScript !== "function"`, because a modal alert blocks the bridge).
To target a comp you just created, call `comp.openInViewer()` first so it becomes active.


## Setup
- MCP server: `<adobe-bridges>/servers/after-effects/index.js` (compiled; the TypeScript source and build setup live in the original
  `after-effects-mcp` project). Tools appear as `mcp__plugin_adobe-bridges_after-effects__*`.
- AE-side bridge panel: `<adobe-bridges>/servers/after-effects/scripts/mcp-bridge-auto.jsx`. AE runs the **installed copy** at
  `/Applications/Adobe After Effects 20XX/Scripts/ScriptUI Panels/mcp-bridge-auto.jsx` (root-owned).
- Install/update the panel (needs an admin password, so the **user** runs it in Terminal):
  `sudo node "<adobe-bridges>/servers/after-effects/install-bridge.js"`, then restart AE.
- Comms are file-based via `~/Documents/ae-mcp-bridge/`: the server writes `ae_command.json` (`{command, args, status:"pending"}`),
  the panel polls every 2s and writes `ae_mcp_result.json` (tagged with `_commandExecuted`).
- AE needs **Window > mcp-bridge-auto.jsx** open with Auto-run checked.

## Running arbitrary ExtendScript (preferred for anything non-trivial)
- Bridge command `runScript`, args `{code}` or `{filePath}`, optional `undoName`. Last expression's value is
  returned as `result`. Wrapped in one undo group.
- MCP tool: `run-extendscript` (waits for the result itself, no need for `get-results`).
- Quickest from Bash: `ae-run file.jsx` or `ae-run -e 'code'` (on PATH) — queues runScript,
  waits, prints the result JSON. Use it to verify results too (e.g. read `prop.valueAtTime(t,false)`,
  `prop.expressionError`).
- Manual fallback: write
  `{"command":"runScript","args":{"filePath":"/abs/path.jsx"},"status":"pending"}` to
  `~/Documents/ae-mcp-bridge/ae_command.json`, wait ~3s, read `ae_mcp_result.json`.
- Built-in predefined commands are limited: no null layers, masks are closed straight polygons only,
  `setLayerExpression` only reaches Transform/Effects/Text properties (not shape paths). Use runScript instead.

## ExtendScript cheat sheet
- Comp: `app.project.activeItem` (see rule above). New comp:
  `app.project.items.addComp(name, w, h, pixelAspect, duration, fps)` then `.openInViewer()`.
- Shape layer: `comp.layers.addShape()` → `layer.property("ADBE Root Vectors Group")`.
  - Path: `.addProperty("ADBE Vector Shape - Group")`, set `.property("ADBE Vector Shape").setValue(shape)`.
  - `new Shape()`: `vertices`, `inTangents`, `outTangents` (relative to vertex), `closed`.
  - Group: `"ADBE Vector Group"` → contents `"ADBE Vectors Group"`.
  - Ellipse `"ADBE Vector Shape - Ellipse"` (size `"ADBE Vector Ellipse Size"`), Fill `"ADBE Vector Graphic - Fill"`
    (`"ADBE Vector Fill Color"`), Stroke `"ADBE Vector Graphic - Stroke"` (`"ADBE Vector Stroke Color"`,
    `"ADBE Vector Stroke Width"`, `"ADBE Vector Stroke Line Cap"` 1 butt/2 round/3 projecting).
  - New shape layer: position = comp center, anchor [0,0] → path coords are relative to comp center.
- Null: `comp.layers.addNull()`. Effects: `layer.property("ADBE Effect Parade").addProperty("ADBE Slider Control")`;
  slider value is `.property(1)`.
- Transform: `layer.property("ADBE Transform Group").property("ADBE Position")`, set `.expression = "..."`.
- Colors are 0–1 floats. `comp.layers.add*` inserts at the top of the stack.

## Expression patterns
- Follow a path with a 0–100 slider, robust to the path layer's transforms/parenting:
  ```js
  var s = thisComp.layer("Controller").effect("Progress")("Slider");
  var L = thisComp.layer("Curve");
  var p = L.toComp(L.content("Curve Path").path.pointOnPath(clamp(s,0,100)/100));
  hasParent ? parent.fromComp(p) : p;
  ```
  Keep the path at the root of the shape layer's Contents (not inside a transformed group),
  since `toComp` only accounts for layer transforms. Related: `path.tangentOnPath(t)` for auto-orient.

