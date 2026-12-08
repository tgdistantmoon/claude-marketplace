#!/bin/zsh
# ins.sh TAG "subject" -> insp.sh (visible layers only) + SO corners + focus band mapped into each page SO
: ${BP_S:?}; D=${0:A:h}; source $D/env.sh || exit 1; t=$1
$D/insp.sh "$@" 2>/dev/null | grep -v "vis=false" | cut -c1-210
(cat $BP_S/hdr.jsx; echo "L4.corners(\"$t\");") > $BP_S/q.jsx
$BIN/ps-run $BP_S/q.jsx | python3 -c "import json,sys;print(json.load(sys.stdin)['result'])" > $BP_S/corners_$t.txt
cd $BP_S && python3 $D/homo.py $t | awk '!seen[$0]++'
