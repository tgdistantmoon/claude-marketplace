#!/bin/zsh
# Usage: runner/split_nest.sh "L3 11"
# For an overlay listed under split_nest in quotes/L<n>_specials.json: the text after the hold cut comes from its own
# nest "Text - <overlay>b". Clones the overlay's text nest as "<nest>b" (19), then swaps the V9/V10 pieces that start at
# the seam to it (08 + Clip > Replace With Clip > From Bin), then verifies the stack (03).
# Run AFTER the overlay is built and BEFORE the card setup (34). Hands off the keyboard/mouse (menu automation).
set -e
setopt pipefail
DIR="${0:A:h}"; ROOT="${DIR:h}"; cd "$ROOT"
OV="${1:?overlay, e.g. 'L3 11'}"
read -r SEAM START TPL SEQ PFX < <(python3 -I - "$ROOT" "$OV" <<'EOF'
import csv, json, sys
root, ov = sys.argv[1], sys.argv[2]
cfg = json.load(open(f"{root}/config/lecture.json")); pfx = f"L{cfg['lecture']}"
spec = json.load(open(f"{root}/quotes/{pfx}_specials.json"))["split_nest"][ov]
r = next(r for r in csv.DictReader(open(f"{root}/quotes/{pfx}_quotes.csv")) if r["overlay"] == ov)
S, D = int(r["stack_start_frame"]), int(r["hold_change_frames"])
print(S + spec["cut"] + (D if D > 0 else 0), S, cfg["template_frame"], cfg["sequence"].replace(" ", " "), pfx)
EOF
)
SEQ="${SEQ//$' '/ }"
NEST="Text - $OV"; NB="${NEST}b"
pause() { perl -e "select(undef,undef,undef,$1)"; }
echo "== $OV: text after the seam at frame $SEAM -> '$NB'"
"$DIR/run_in_premiere.sh" scripts/19_clone_nest.jsx 60 "{src:\"$NEST\",name:\"$NB\",binPath:[\"TEXT OVERLAYS\",\"TEXT\"],back:\"$SEQ\"}" | tail -n 1
for T in 8 9; do
  "$DIR/run_in_premiere.sh" scripts/08_select_for_replace.jsx 60 "{track:$T,startFrame:$SEAM,itemName:\"$NB\"}" | tail -n 1
  "$DIR/menu.sh" Window Timelines "$SEQ"; pause 0.4
  "$DIR/menu.sh" Clip "Replace With Clip" "From Bin"; pause 0.8
done
REPORT=$("$DIR/run_in_premiere.sh" scripts/03_verify_overlay.jsx 60 "{templateFrame:$TPL,newFrame:$START}")
print -r -- "$REPORT" | grep -E "^V(9|10):|DIFF|MISSING|match"
print -r -- "$REPORT" | grep -q "All layers and keyframes match" || { echo "VERIFY FAILED"; exit 5; }
echo "== $OV split done"
