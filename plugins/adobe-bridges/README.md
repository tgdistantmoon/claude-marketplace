# adobe-bridges

Lets Claude Code drive Photoshop, Premiere Pro and After Effects on macOS.

- Commands on PATH: `ps-run`, `pr-run`, `ae-run` (`file.jsx` or `-e 'code'`; print the result JSON).
- MCP tools: `run-extendscript` etc. for each app.
- `/adobe-bridges:setup` checks a computer and installs what's missing (Premiere CEP panel; After Effects panel needs `sudo`).
- Notes for writing scripts: `reference/photoshop.md`, `premiere.md`, `after-effects.md`.
