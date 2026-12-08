#!/bin/zsh
# done.sh TAG so1 [so2..] -> fin.sh + ship.sh + close the main doc
: ${BP_S:?}; D=${0:A:h}; source $D/env.sh || exit 1; t=$1
$D/fin.sh "$@" && $D/ship.sh $t
$BIN/ps-run -e "var r=[];for(var i=app.documents.length-1;i>=0;i--){var d=app.documents[i];if(d.name=='$t.psd'||d.name=='$t.psb'){r.push(d.name);d.close(SaveOptions.DONOTSAVECHANGES);}} 'closed '+r.join(',')+' open='+app.documents.length"
