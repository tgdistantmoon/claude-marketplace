#!/bin/zsh
# Usage: runner/build_all.sh quotes/L<n>_quotes.csv [first_overlay#] [last_overlay#]
# Builds every overlay row in the quote sheet with make_overlay.sh, passing each overlay's hold-cut position from quotes/L<n>_cuts.json (skips rows whose stack already exists,
# and rows whose 'approved' column says no/skip). Logs to inspection/build_all.log. Stops at the first failure.
set -e
DIR="${0:A:h}"; ROOT="${DIR:h}"; cd "$ROOT"
CSV="${1:?quote sheet csv}"; FROM="${2:-1}"; TO="${3:-999}"
LOG="inspection/build_all.log"
python3 -I - "$CSV" "$FROM" "$TO" <<'EOF' > inspection/.overlay_rows
import csv, sys, json, os
cutf = os.path.join(os.path.dirname(sys.argv[1]), sys.argv[1].split("/")[-1].split("_")[0] + "_cuts.json")
CUTS = json.load(open(cutf)) if os.path.exists(cutf) else {}
rows = list(csv.DictReader(open(sys.argv[1], encoding="utf-8")))
lo, hi = int(sys.argv[2]), int(sys.argv[3])
for r in rows:
    lec, num = r["overlay"].split()
    n = int(num)
    if not (lo <= n <= hi): continue
    if r.get("approved", "").strip().lower() in ("no", "n", "skip", "x"): continue
    print(n, r["stack_start_frame"], r["hold_change_frames"], lec[1:], CUTS.get(r["overlay"], ""))
EOF
while read -r N START DELTA LEC CUT; do
  if "$DIR/run_in_premiere.sh" scripts/09_pasted_start.jsx 30 "{track:6,targetFrame:$START}" </dev/null 2>/dev/null | tail -n 1 | grep -qx "$((START + 81))"; then
    echo "L$LEC $(printf %02d $N): already built, skipping" | tee -a "$LOG"; continue
  fi
  "$DIR/make_overlay.sh" "$N" "$START" "$DELTA" "$LEC" $CUT </dev/null 2>&1 | tee -a "$LOG"
  [[ ${pipestatus[1]} -eq 0 ]] || { echo "STOPPED at overlay $N" | tee -a "$LOG"; rm -f inspection/.overlay_rows; exit 1; }
done < inspection/.overlay_rows
rm -f inspection/.overlay_rows
echo "ALL DONE" | tee -a "$LOG"
