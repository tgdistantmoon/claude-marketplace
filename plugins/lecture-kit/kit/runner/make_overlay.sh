#!/bin/zsh
# Usage: runner/make_overlay.sh <overlay#> <stackStartFrame> [holdDeltaFrames=0] [lecture#=2] [cut (stack-relative hold-cut position; default 310 shrink / 700 grow)]
#   e.g. runner/make_overlay.sh 1 914 -800
# Builds one overlay stack hands-off by duplicating the parked template stack:
#   1. duplicate + rename + bin the Text and Background Plate nests (reuses them if they already exist)  (02)
#   2. select the template stack, playhead -> stackStart, target V6                                    (07)
#   3. Edit > Copy, Edit > Paste                                                                         (menus)
#   4. Replace V7 / V9 / V10 with the new nests (Clip > Replace With Clip > From Bin)                    (08 + menus)
#   5. stretch/shrink the hold without touching keyframes                                                (11)
#   6. verify nests + every keyframe against the template                                                (03)
# Lecture number, template frame and sequence come from config/lecture.json (env TEMPLATE_FRAME / SEQ_NAME override)
# Don't touch the keyboard/mouse while it runs. Stops at the first failure.
set -e
setopt pipefail      # a failed step inside a pipe (e.g. a refused paste) must stop the build
DIR="${0:A:h}"; ROOT="${DIR:h}"; cd "$ROOT"
_cfg() { python3 -I -c 'import json,sys; c=json.load(open(sys.argv[1])); print(c.get(sys.argv[2], ""))' "$ROOT/config/lecture.json" "$1" 2>/dev/null; }
OV="$1"; TARGET="$2"; DELTA="${3:-0}"; LEC="${4:-$(_cfg lecture)}"; CUT="${5:-}"
[[ -n "$OV" && -n "$TARGET" ]] || { echo "usage: make_overlay.sh <overlay#> <stackStartFrame> [holdDelta] [lecture#]"; exit 1; }
TEMPLATE_FRAME="${TEMPLATE_FRAME:-$(_cfg template_frame)}"   # the sample overlay at the end of the edit (setup/new_lecture.py)
SEQ_NAME="${SEQ_NAME:-$(_cfg sequence)}"
OV2=$(printf %02d "$OV")
TEXT="Text - L$LEC $OV2"; BG="Background Plate - L$LEC $OV2"
run() { "$DIR/run_in_premiere.sh" "$@" | tail -n +6; }
val() { "$DIR/run_in_premiere.sh" "$@" | tail -n 1; }
pause() { perl -e "select(undef,undef,undef,$1)"; }
focus_timeline() { "$DIR/menu.sh" Window Timelines "$SEQ_NAME"; pause 0.4; }

echo "== L$LEC $OV2: stack at frame $TARGET, hold change $DELTA"
echo "-- 1. nests"
"$DIR/run_in_premiere.sh" scripts/02_prep_new_overlay.jsx 60 "{lecture:$LEC,overlay:$OV,nestsOnly:true,reuseExisting:true,templateFrame:$TEMPLATE_FRAME}" >/dev/null
grep -q '"ok": true' inspection/02_prep_result.json || { cat inspection/02_prep_result.json; exit 1; }

echo "-- 2. select template"
run scripts/07_select_for_copy.jsx 60 "{targetFrame:$TARGET,templateFrame:$TEMPLATE_FRAME}"

echo "-- 3. copy / paste"
focus_timeline
"$DIR/menu.sh" Edit Copy; pause 0.5
"$DIR/menu.sh" Edit Paste; pause 1.5

echo "-- 4. replace nests"
for spec in "6|$BG" "8|$TEXT" "9|$TEXT"; do
  T="${spec%%|*}"; NAME="${spec#*|}"
  START=$(val scripts/09_pasted_start.jsx 60 "{track:$T,targetFrame:$TARGET}")
  [[ "$START" == <-> ]] || { echo "could not find pasted clip on V$((T+1)): $START"; exit 1; }
  run scripts/08_select_for_replace.jsx 60 "{track:$T,startFrame:$START,itemName:\"$NAME\"}" >/dev/null
  focus_timeline
  "$DIR/menu.sh" Clip "Replace With Clip" "From Bin"; pause 0.8
done

if [[ "$DELTA" != "0" ]]; then
  echo "-- 5. retime hold ($DELTA f)"
  RT=$("$DIR/run_in_premiere.sh" scripts/11_retime_hold.jsx 120 "{stackStart:$TARGET,holdDelta:$DELTA${CUT:+,cut:$CUT}}") || { print -r -- "$RT"; echo "RETIME FAILED"; exit 7; }
  print -r -- "$RT" | tail -n 1
fi

echo "-- 5b. background zoom: move it from the nest onto the BG clip(s), template speed"
run scripts/14_bg_zoom.jsx 60 "{nest:\"$BG\",stackStart:$TARGET,zoomFrom:125,zoomTo:100,zoomFrames:1399}" | grep -E "^BG piece|static"
ZOOM=$("$DIR/run_in_premiere.sh" scripts/15_sample_bg_zoom.jsx 60 "{stackStart:$TARGET}" | tail -n 1)
echo "   $ZOOM"
[[ "$ZOOM" == *"0.0000"* || "$ZOOM" == *"0.000"[0-9]* ]] || { echo "ZOOM CHECK FAILED"; exit 6; }

echo "-- 6. verify"
REPORT=$("$DIR/run_in_premiere.sh" scripts/03_verify_overlay.jsx 60 "{templateFrame:$TEMPLATE_FRAME,newFrame:$TARGET}")
print -r -- "$REPORT" | grep -E "^New:|^V[0-9]+:|DIFF|MISSING|match|problem"
print -r -- "$REPORT" | grep -q "All layers and keyframes match" || { echo "VERIFY FAILED"; exit 5; }
print -r -- "$REPORT" | grep -q "hold change $DELTA f)" || { echo "VERIFY FAILED: hold change is not $DELTA f"; exit 5; }
for chk in "V7|$BG" "V9|$TEXT" "V10|$TEXT"; do
  print -r -- "$REPORT" | grep "^${chk%%|*}:" | grep -qF "new '${chk#*|}'" || { echo "VERIFY FAILED: ${chk%%|*} is not using '${chk#*|}'"; exit 5; }
done
echo "== L$LEC $OV2 done"
