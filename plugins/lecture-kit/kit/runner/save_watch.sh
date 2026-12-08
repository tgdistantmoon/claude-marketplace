#!/bin/bash
# Saves the project after each overlay the build finishes (while the build process is alive). Log: inspection/build_fresh.log
cd "$(dirname "$0")/.."; BP=$1
tail -n 0 -f inspection/build_fresh.log | while IFS= read -r l; do
  case "$l" in *" done"|*"ALL OVERLAYS DONE"*|*FAILED*)
    r=$(runner/run_in_premiere.sh scripts/77_save_project.jsx 300 '{}' 2>&1 | tail -1)
    echo "$(date +%H:%M:%S) watcher: $r" >> inspection/build_fresh.log ;;
  esac
done &
TP=$!
while kill -0 "$BP" 2>/dev/null; do sleep 10; done; sleep 120; pkill -P $TP; kill $TP 2>/dev/null
