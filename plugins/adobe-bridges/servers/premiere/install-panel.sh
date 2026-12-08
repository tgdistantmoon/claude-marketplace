#!/bin/bash
# Copy the MCP Bridge CEP panel into the user's CEP extensions folder (no sudo needed).
set -e
SRC="$(cd "$(dirname "$0")" && pwd)/panel/"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/com.distantmoon.premiere-mcp-bridge/"
mkdir -p "$DEST"
rsync -a --delete "$SRC" "$DEST"
echo "Installed to $DEST"
echo "Restart Premiere Pro (first install) or close/reopen Window > Extensions > MCP Bridge."
