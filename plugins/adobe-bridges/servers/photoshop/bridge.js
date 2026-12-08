// Runs ExtendScript in Photoshop via AppleScript `do javascript` (macOS). No Photoshop-side panel needed.
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HOST_JSX = path.join(path.dirname(fileURLToPath(import.meta.url)), "host.jsx");

function sh(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 64 * 1024 * 1024, ...opts }, (err, stdout, stderr) => {
      if (err) {
        err.stderr = stderr;
        reject(err);
      } else resolve(stdout);
    });
  });
}

// Pick the Photoshop to talk to: $PHOTOSHOP_APP, else the newest running version. Never launches one.
export async function findPhotoshop() {
  if (process.env.PHOTOSHOP_APP) return process.env.PHOTOSHOP_APP;
  const ps = await sh("ps", ["-axo", "comm="]);
  const years = [...ps.matchAll(/Adobe Photoshop (\d{4})\.app\/Contents\/MacOS\/Adobe Photoshop \1$/gm)].map((m) => +m[1]);
  if (!years.length) throw new Error("Photoshop is not running. Launch Adobe Photoshop and try again.");
  return `Adobe Photoshop ${Math.max(...years)}`;
}

const asStr = (s) => '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';

/**
 * Run ExtendScript. Returns the bridge JSON string: {"ok":true,"result":...} or {"ok":false,"error":...,"line":N}.
 * @param {{code?: string, filePath?: string, undoName?: string, timeoutMs?: number}} opts
 */
export async function runExtendScript({ code, filePath, undoName, timeoutMs = 60000 }) {
  const app = await findPhotoshop();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ps-mcp-"));
  try {
    let script = filePath;
    if (!script) {
      script = path.join(dir, "script.jsx");
      fs.writeFileSync(script, code, "utf8");
    }
    const js =
      `$.evalFile(new File(${JSON.stringify(HOST_JSX)}));` +
      `__mcp.run(${JSON.stringify(path.resolve(script))}, ${JSON.stringify(undoName || "")});`;
    const secs = Math.ceil(timeoutMs / 1000);
    const osa =
      `with timeout of ${secs} seconds\n` +
      `tell application ${asStr(app)} to do javascript ${asStr(js)}\n` +
      `end timeout`;
    try {
      const out = (await sh("osascript", ["-e", osa], { timeout: timeoutMs + 5000 })).trim();
      return out || '{"ok":false,"error":"Empty result from Photoshop","line":0}';
    } catch (e) {
      const msg = String(e.stderr || e.message || e).trim();
      let hint = "";
      if (/-1743|not allowed|Not authorized/i.test(msg))
        hint = " — allow automation: System Settings > Privacy & Security > Automation > (your terminal/editor) > " + app;
      else if (/-1712|timed out/i.test(msg) || e.killed)
        hint = ` — timed out after ${secs}s (the script may still be running in Photoshop)`;
      return JSON.stringify({ ok: false, error: msg + hint, line: 0 });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
