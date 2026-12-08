#!/usr/bin/env node
// MCP server for Adobe Photoshop. Sends ExtendScript through AppleScript `do javascript` (macOS).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { runExtendScript, findPhotoshop } from "./bridge.js";

function textResult(text, isError = false) {
  return { content: [{ type: "text", text }], isError };
}

async function runES(args) {
  const out = await runExtendScript(args);
  let ok = true;
  try { ok = JSON.parse(out).ok !== false; } catch {}
  return textResult(out, !ok);
}

const server = new McpServer({ name: "PhotoshopMCP", version: "1.0.0" });

server.tool(
  "run-extendscript",
  "Execute ExtendScript in Adobe Photoshop and return the value of the last expression as JSON " +
    "({ok, result} or {ok:false, error, line}). Return plain objects/arrays/strings/numbers; DOM objects are stringified, " +
    "UnitValues become numbers. Operate on app.activeDocument (error if app.documents.length === 0). " +
    "Dialogs are suppressed (DialogModes.NO) during the run. Pass undoName to collapse the script into one History state.",
  {
    code: z.string().optional().describe("ExtendScript source. The last expression's value is returned."),
    filePath: z.string().optional().describe("Absolute path to a .jsx file to evaluate instead of inline code."),
    undoName: z.string().optional().describe("If set (and a document is open), wrap the script in one History state with this name."),
    timeoutMs: z.number().int().positive().optional().describe("How long to wait for the result (default 60000)."),
  },
  async ({ code, filePath, undoName, timeoutMs = 60000 }) => {
    if (!code && !filePath) return textResult("Error: provide either 'code' or 'filePath'.", true);
    return runES({ code, filePath, undoName, timeoutMs });
  }
);

const DOC_INFO_JSX = `
(function () {
  var out = { photoshop: app.version, openDocuments: [] };
  for (var i = 0; i < app.documents.length; i++) out.openDocuments.push(app.documents[i].name);
  if (!app.documents.length) { out.activeDocument = null; return out; }
  var d = app.activeDocument, oldUnits = app.preferences.rulerUnits;
  app.preferences.rulerUnits = Units.PIXELS;
  function path() { try { return d.fullName.fsName; } catch (e) { return null; } }
  function walk(layers, depth) {
    var arr = [];
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i], o = { name: L.name, type: L.typename, visible: L.visible, opacity: L.opacity };
      try { o.blendMode = String(L.blendMode).replace("BlendMode.", ""); } catch (e) {}
      if (L.typename === "ArtLayer") {
        o.kind = String(L.kind).replace("LayerKind.", "");
        try { var b = L.bounds; o.bounds = [b[0].value, b[1].value, b[2].value, b[3].value]; } catch (e) {}
        if (L.kind === LayerKind.TEXT) try { o.text = L.textItem.contents; } catch (e) {}
      } else if (depth < MAXDEPTH) {
        o.layers = walk(L.layers, depth + 1);
      }
      arr.push(o);
    }
    return arr;
  }
  try {
    out.activeDocument = {
      name: d.name, path: path(), width: d.width.value, height: d.height.value,
      resolution: d.resolution, mode: String(d.mode).replace("DocumentMode.", ""),
      bitsPerChannel: String(d.bitsPerChannel).replace("BitsPerChannelType.", ""),
      saved: d.saved, activeLayer: d.activeLayer ? d.activeLayer.name : null,
      layers: walk(d.layers, 0)
    };
  } finally { app.preferences.rulerUnits = oldUnits; }
  return out;
})()`;

server.tool(
  "get-document-info",
  "Summarize Photoshop: version, open documents, and the active document's size (px), resolution, mode and layer tree.",
  { maxDepth: z.number().int().nonnegative().optional().describe("How deep to descend into layer groups (default 5).") },
  async ({ maxDepth = 5 }) => runES({ code: DOC_INFO_JSX.replace(/MAXDEPTH/g, String(maxDepth)), timeoutMs: 30000 })
);

server.tool(
  "bridge-status",
  "Check whether Photoshop is running and scriptable via AppleScript.",
  {},
  async () => {
    try {
      const app = await findPhotoshop();
      const out = await runExtendScript({ code: "({ version: app.version, documents: app.documents.length })", timeoutMs: 10000 });
      return textResult(JSON.stringify({ app, bridge: JSON.parse(out) }), JSON.parse(out).ok === false);
    } catch (e) {
      return textResult(String(e.message || e), true);
    }
  }
);

await server.connect(new StdioServerTransport());
