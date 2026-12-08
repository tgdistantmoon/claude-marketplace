#!/usr/bin/env node
// MCP server for Adobe Premiere Pro. Talks to the "MCP Bridge" CEP panel over localhost HTTP.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.PREMIERE_MCP_PORT || 47823);
const TOKEN_FILE = path.join(os.homedir(), "Documents", "premiere-mcp-bridge", "token");
const NOT_RUNNING =
  "Premiere bridge not reachable. In Premiere Pro open Window > Extensions > MCP Bridge (keep the panel open).";

async function bridge(route, body, timeoutMs = 30000) {
  let token;
  try {
    token = fs.readFileSync(TOKEN_FILE, "utf8").trim();
  } catch {
    throw new Error(NOT_RUNNING + " (no token file yet)");
  }
  let res;
  try {
    res = await fetch(`http://127.0.0.1:${PORT}${route}`, {
      method: body ? "POST" : "GET",
      headers: { "x-mcp-token": token, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    if (e.name === "TimeoutError") throw new Error(`Timed out after ${timeoutMs}ms (script may still be running in Premiere).`);
    throw new Error(NOT_RUNNING);
  }
  return res.text();
}

function textResult(text, isError = false) {
  return { content: [{ type: "text", text }], isError };
}

async function runES(args, timeoutMs) {
  try {
    const out = await bridge("/eval", args, timeoutMs);
    let ok = true;
    try { ok = JSON.parse(out).ok !== false; } catch {}
    return textResult(out, !ok);
  } catch (e) {
    return textResult(String(e.message || e), true);
  }
}

const server = new McpServer({ name: "PremiereProMCP", version: "1.0.0" });

server.tool(
  "run-extendscript",
  "Execute ExtendScript in Adobe Premiere Pro and return the value of the last expression as JSON " +
    "({ok, result} or {ok:false, error, line}). Return plain objects/arrays/strings/numbers; DOM objects are stringified. " +
    "Useful globals: app.project, app.project.activeSequence, app.enableQE() then qe.project. Times: Time objects have .seconds and .ticks (254016000000 ticks/s).",
  {
    code: z.string().optional().describe("ExtendScript source. The last expression's value is returned."),
    filePath: z.string().optional().describe("Absolute path to a .jsx file to evaluate instead of inline code."),
    timeoutMs: z.number().int().positive().optional().describe("How long to wait for the result (default 30000)."),
  },
  async ({ code, filePath, timeoutMs = 30000 }) => {
    if (!code && !filePath) return textResult("Error: provide either 'code' or 'filePath'.", true);
    return runES(filePath ? { filePath } : { code }, timeoutMs);
  }
);

const PROJECT_INFO_JSX = `
(function () {
  var p = app.project, out = { project: p.name, path: p.path, sequences: [] };
  for (var i = 0; i < p.sequences.numSequences; i++) {
    var s = p.sequences[i];
    out.sequences.push({ name: s.name, id: s.sequenceID });
  }
  var seq = p.activeSequence;
  if (!seq) { out.activeSequence = null; return out; }
  var TPS = 254016000000;
  function tracks(col, max) {
    var arr = [];
    for (var t = 0; t < col.numTracks; t++) {
      var tr = col[t], clips = [];
      for (var c = 0; c < tr.clips.numItems && c < max; c++) {
        var k = tr.clips[c], media = null;
        try { media = k.projectItem ? k.projectItem.getMediaPath() : null; } catch (e) {}
        clips.push({ name: k.name, start: k.start.seconds, end: k.end.seconds,
          inPoint: k.inPoint.seconds, outPoint: k.outPoint.seconds, media: media });
      }
      arr.push({ index: t, name: tr.name, muted: tr.isMuted(), clipCount: tr.clips.numItems, clips: clips });
    }
    return arr;
  }
  out.activeSequence = {
    name: seq.name, id: seq.sequenceID,
    width: seq.frameSizeHorizontal, height: seq.frameSizeVertical,
    fps: Math.round(TPS / Number(seq.timebase) * 1000) / 1000,
    durationSeconds: Number(seq.end) / TPS,
    playheadSeconds: seq.getPlayerPosition().seconds,
    videoTracks: tracks(seq.videoTracks, MAXCLIPS),
    audioTracks: tracks(seq.audioTracks, MAXCLIPS)
  };
  return out;
})()`;

server.tool(
  "get-project-info",
  "Summarize the open Premiere Pro project: sequences, and the active sequence's settings, tracks and clips (times in seconds).",
  { maxClipsPerTrack: z.number().int().positive().optional().describe("Cap clips listed per track (default 100).") },
  async ({ maxClipsPerTrack = 100 }) =>
    runES({ code: PROJECT_INFO_JSX.replace(/MAXCLIPS/g, String(maxClipsPerTrack)) }, 30000)
);

server.tool(
  "bridge-status",
  "Check whether the Premiere Pro MCP Bridge panel is running and reachable.",
  {},
  async () => {
    try {
      return textResult(await bridge("/health", null, 5000));
    } catch (e) {
      return textResult(String(e.message || e), true);
    }
  }
);

await server.connect(new StdioServerTransport());
