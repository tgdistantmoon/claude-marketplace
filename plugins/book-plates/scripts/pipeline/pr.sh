#!/bin/zsh
# pr.sh '<CFG json>' script.jsx [extra-js]  -> runs pr_common.jsx + script in Premiere with $.global.__CFG set; extra-js runs first (e.g. '$.global.__PLAN=[...]')
D=${0:A:h}; source $D/env.sh || exit 1; : ${BP_S:?}
(echo "\$.global.__VFX=\"$BP_VFX\"; \$.global.__CFG=$1;"; echo "${3:-}"; echo "\$.evalFile(new File(\"$D/pr_common.jsx\"));"; echo "\$.evalFile(new File(\"$D/$2\"));") > $BP_S/prq.jsx
PR_TIMEOUT=${PR_TIMEOUT:-600} $BIN/pr-run $BP_S/prq.jsx
