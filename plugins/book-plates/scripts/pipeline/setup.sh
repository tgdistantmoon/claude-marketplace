#!/bin/zsh
# setup.sh  -> prepares $BP_S (scratch dir) for a pipeline run. Needs BP_S and BP_LESSON (e.g. L07).
: ${BP_S:?set BP_S to the session scratch dir}; : ${BP_LESSON:?set BP_LESSON, e.g. L07}
D=${0:A:h}; source $D/env.sh || exit 1; BPDIR=${D:h}
# BP_VFX (the course VFX root: BC_Psd, BC_Plates, BC_Exports) comes from book-plates.json via env.sh.
mkdir -p $BP_S/r $BP_S/png $BP_S/cut0 $BP_S/verify $BP_S/src
: > $BP_S/txt.jsx; touch $BP_S/srclist.txt $BP_S/finish_log.txt $BP_S/shipped.txt
cat > $BP_S/hdr.jsx <<JSX
\$.global.__S = "$BP_S/"; \$.global.__VFX = "$BP_VFX"; \$.global.__LESSON = "$BP_LESSON"; \$.global.__BPDIR = "$BPDIR";
var _a = new File("$D/plates.jsx"); _a.encoding = "UTF-8"; \$.evalFile(_a);
JSX
E="$BP_VFX/BC_Exports/$BP_LESSON"; mkdir -p "$E"
echo "ready: $BP_S (lesson $BP_LESSON, VFX root $BP_VFX, exports -> $E)"
