#!/usr/bin/env node
// CLI used by ps-run.sh:  node cli.js file.jsx   |   node cli.js -e 'code'
import path from "node:path";
import { runExtendScript } from "./bridge.js";

const [a, b] = process.argv.slice(2);
if (!a) {
  console.error("usage: ps-run.sh file.jsx | ps-run.sh -e 'code'");
  process.exit(2);
}
const opts = a === "-e" ? { code: b } : { filePath: path.resolve(a) };
if (process.env.PS_UNDO) opts.undoName = process.env.PS_UNDO;
if (process.env.PS_TIMEOUT) opts.timeoutMs = Number(process.env.PS_TIMEOUT) * 1000;
const out = await runExtendScript(opts);
console.log(out);
try { if (JSON.parse(out).ok === false) process.exit(1); } catch {}
