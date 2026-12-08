#!/bin/zsh
# insp.sh TAG "subject"  -> open PSD/PSB, place hidden SOURCE SO (image from srclist.txt), inspect, write r/TAG_tree.txt + s.jpg
: ${BP_S:?}; D=${0:A:h}; source $D/env.sh || exit 1
t=$1; img=$(grep "^$t|" $BP_S/srclist.txt | cut -d'|' -f2)
rm -f $BP_S/r/${t}_*.jpg(N)
cat $BP_S/hdr.jsx > $BP_S/o.jsx
printf 'L4.open("%s", "%s", "%s");\nL4.inspect("%s");\n' "$t" "$img" "$2" "$t" >> $BP_S/o.jsx
PS_TIMEOUT=600 $BIN/ps-run $BP_S/o.jsx | python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('result',d))" > $BP_S/r/${t}_tree.txt
cut -c1-200 $BP_S/r/${t}_tree.txt | grep -v "copy vis=false"
python3 $ROOT/scripts/sheet.py $BP_S/s.jpg $BP_S/r/${t}_comp.jpg $BP_S/r/${t}_Layer*.jpg(N) --h 800 >/dev/null
