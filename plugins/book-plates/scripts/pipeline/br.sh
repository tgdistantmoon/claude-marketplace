#!/bin/zsh
# br.sh '<CFG json>' br_script.jsx ['<extra js run first>']  -> runs br_common.jsx + the script in Premiere.
# CFG = {proj:"<part of B-Roll master project name>", seq:"<sequence>", out:"<scratch dir>/"}
# If BR_JSON=<file> is set, the script's result is written there as JSON; otherwise the result is printed.
D=${0:A:h}; source $D/env.sh || exit 1; : ${BP_S:?set BP_S to the scratch dir}
X=$2; [[ $X == /* ]] || X="$D/$X"   # script: name in this folder or an absolute path
(echo "\$.global.__VFX=\"$BP_VFX\"; \$.global.__CFG=$1;"; echo "${3:-}"; echo "\$.evalFile(new File(\"$D/br_common.jsx\"));"; echo "\$.evalFile(new File(\"$X\"));") > $BP_S/brq.jsx
PR_TIMEOUT=${PR_TIMEOUT:-900} $BIN/pr-run $BP_S/brq.jsx | python3 -c '
import json,sys,os
d=json.load(sys.stdin); r=d.get("result",d); o=os.environ.get("BR_JSON")
if not d.get("ok",True) or "error" in d: print(json.dumps(d,indent=1)); sys.exit(1)
if o: json.dump(r,open(o,"w"),indent=1); print("wrote",o)
else: print(r if isinstance(r,str) else json.dumps(r,indent=1))'
