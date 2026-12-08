#!/bin/zsh
# Usage: runner/run_in_premiere.sh scripts/<name>.jsx [timeout_seconds] [ARGS-js-object]
#   e.g. runner/run_in_premiere.sh scripts/07_select_for_copy.jsx 60 '{targetFrame:1858}'
# Queues a script for the Claude Script Runner panel in Premiere and waits for the result.
# ARGS (optional) is available to the script as the global variable ARGS.
set -e
DIR="${0:A:h}"
source "$DIR/env.sh"          # RUNNER_DIR = this machine's local queue for this project (see setup/setup.sh)
SCRIPT="${1:A}"
TIMEOUT="${2:-120}"
ARGS_JS="$3"; [[ -n "$ARGS_JS" ]] || ARGS_JS='{}'
[[ -f "$SCRIPT" ]] || { echo "No such script: $1"; exit 1; }

# Panel alive? (heartbeat updated every second)
if [[ ! -f "$RUNNER_DIR/heartbeat.txt" ]] || (( $(date +%s) - $(stat -f %m "$RUNNER_DIR/heartbeat.txt") > 5 )); then
  echo "Runner panel is not running (or setup not done). Run setup/setup.sh, then in Premiere: Window > Extensions > Claude Runner – ${PROJECT_DIR:t}"
  exit 2
fi

JOB="job-$(date +%Y%m%d-%H%M%S)-$$-$RANDOM-${SCRIPT:t:r}"
mkdir -p "$RUNNER_DIR/queue" "$RUNNER_DIR/done"
# The stub evals the real script so $.fileName points at scripts/ (scripts use it to find the project folder).
{
  print -r -- "var ARGS = $ARGS_JS;"
  print -r -- "\$.evalFile(new File(\"${SCRIPT//\"/\\\"}\"));"
} > "$RUNNER_DIR/queue/$JOB.tmp"
mv "$RUNNER_DIR/queue/$JOB.tmp" "$RUNNER_DIR/queue/$JOB.jsx"

for (( i = 0; i < TIMEOUT * 2; i++ )); do
  if [[ -f "$RUNNER_DIR/done/$JOB.result.txt" ]]; then
    RES="$(cat "$RUNNER_DIR/done/$JOB.result.txt")"
    print -r -- "$RES"
    [[ "$RES" == *$'\n\nOK'* ]] && exit 0 || exit 4
  fi
  sleep 0.5
done
echo "Timed out after ${TIMEOUT}s waiting for $JOB (it may still be running in Premiere)."
exit 3
