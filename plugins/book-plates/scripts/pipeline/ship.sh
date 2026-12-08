#!/bin/zsh
# ship.sh TAG -> copy $BP_S/png/TAG.png into BC_Exports/$BP_LESSON with versioning (never overwrites), decode-check
D=${0:A:h}; source $D/env.sh || exit 1; : ${BP_S:?}; : ${BP_LESSON:?}
E="$BP_VFX/BC_Exports/$BP_LESSON"
t=$1; n="$t.png"; v=2
while [[ -e "$E/$n" ]]; do n=$(printf "%s_v%02d.png" $t $v); v=$((v+1)); done
cp -n "$BP_S/png/$t.png" "$E/$n" && python3 -c "from PIL import Image;im=Image.open('$E/$n');im.load();print('$n',im.size,im.mode,'OK')"
echo "$t -> $n" >> $BP_S/shipped.txt
