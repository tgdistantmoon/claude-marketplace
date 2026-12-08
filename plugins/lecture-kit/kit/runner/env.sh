#!/bin/zsh
# Sourced by the runner scripts. Works out this project's identity and this MACHINE's local state folder.
#   PROJECT_DIR : the project folder (may live on the network share)
#   SLUG        : short unique id for this project on this machine (folder name + hash of its path)
#   STATE_DIR   : ~/Library/Application Support/ClaudeTextOverlays/<SLUG>  (runner queue, heartbeat, machine.json)
#   PREMIERE_PROC: the Premiere process name (from machine.json, written by setup/setup.sh)
PROJECT_DIR="${${(%):-%x}:A:h:h}"
_name="${PROJECT_DIR:t}"; _name="${_name//[^A-Za-z0-9]/}"
_hash=$(print -rn -- "$PROJECT_DIR" | shasum | cut -c1-6)
SLUG="${_name[1,24]}-${_hash}"
STATE_DIR="$HOME/Library/Application Support/ClaudeTextOverlays/$SLUG"
RUNNER_DIR="$STATE_DIR/runner"
PREMIERE_PROC=""
if [[ -f "$STATE_DIR/machine.json" ]]; then
  PREMIERE_PROC=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["premiere_proc"])' "$STATE_DIR/machine.json" 2>/dev/null)
fi
[[ -n "$PREMIERE_PROC" ]] || PREMIERE_PROC=$(ls /Applications 2>/dev/null | grep -E '^Adobe Premiere Pro 20[0-9]{2}$' | sort | tail -n 1)
