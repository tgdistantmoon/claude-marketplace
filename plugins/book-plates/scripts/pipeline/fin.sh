#!/bin/zsh
# fin.sh TAG so1 [so2...] -> save SOs, restore main visibility, hide SOURCE, save PSD (PSB fallback), export transparent PNG to $BP_S/png
: ${BP_S:?}; D=${0:A:h}; source $D/env.sh || exit 1
t=$1; shift; arr=""; for x in "$@"; do arr="$arr\"$x\","; done
cat $BP_S/hdr.jsx > $BP_S/f.jsx; echo "L4.finish(\"$t\", [${arr%,}]);" >> $BP_S/f.jsx
PS_TIMEOUT=900 $BIN/ps-run $BP_S/f.jsx | python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('result',d))" | tee -a $BP_S/finish_log.txt
python3 $D/chk.py $BP_S/png/$t.png
P="$BP_VFX/BC_Psd/B-Roll"
if tail -1 $BP_S/finish_log.txt | grep -q "SAVED AS PSB"; then
  if [[ -s "$P/$t.psb" && -e "$P/$t.psd" ]]; then mkdir -p "$P/A. Old(psd)"; n="$t.psd"; v=2
    while [[ -e "$P/A. Old(psd)/$n" ]]; do n=$(printf "%s_v%02d.psd" $t $v); v=$((v+1)); done
    mv -n "$P/$t.psd" "$P/A. Old(psd)/$n" && echo "PSD->PSB: moved $t.psd to A. Old(psd)/$n" | tee -a $BP_S/finish_log.txt; fi; fi
