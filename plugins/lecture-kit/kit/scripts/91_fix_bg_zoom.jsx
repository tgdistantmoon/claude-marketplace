/* 91_fix_bg_zoom.jsx — ARGS {firsts:[first plate piece start, ...]}  Re-keys the BG plate zoom on V10 over the whole chain of
   pieces (125 -> 100 over 1399 f, constant speed, longer overlays start higher) on the LAST keyed Transform of each piece, and sets any
   other Transform on the piece to a static 100 (identity). Use instead of 14 when a piece already has a Transform below Lumetri:
   14 only checks components[2] and ADDS a second zoom Transform there (double zoom, 2026-12-08). Check with 15 = 0.0000. */
(function(){var s=app.project.activeSequence,t=Number(s.timebase),tr=s.videoTracks[9],o=[];
function F(x){return Math.round(Number(x.ticks)/t);}function T(f){var x=new Time();x.ticks=String(Math.round(f*t));return x;}
function byStart(f){for(var i=0;i<tr.clips.numItems;i++)if(F(tr.clips[i].start)===f)return tr.clips[i];return null;}
function sh(cm){for(var p=0;p<cm.properties.numItems;p++)if(cm.properties[p].displayName==="Scale Height")return cm.properties[p];return null;}
for(var n=0;n<ARGS.firsts.length;n++){var ch=[byStart(ARGS.firsts[n])];if(!ch[0]){o.push("no piece "+ARGS.firsts[n]);continue;}
 while(true){var nx=byStart(F(ch[ch.length-1].end));if(!nx||nx.name!==ch[0].name)break;ch.push(nx);}
 var b0=F(ch[0].start),len=F(ch[ch.length-1].end)-b0,R=25/1399,ST=Math.max(125,100+R*len);
 for(var i=0;i<ch.length;i++){var c=ch[i],ps=F(c.start),pe=F(c.end),pin=F(c.inPoint),tfs=[];
  for(var q=0;q<c.components.numItems;q++)if(c.components[q].displayName==="Transform"&&sh(c.components[q]))tfs.push(c.components[q]);
  if(!tfs.length){o.push("no Transform on "+ps);continue;}
  var main=tfs[tfs.length-1];
  for(var k=0;k<tfs.length-1;k++){var x=sh(tfs[k]);x.setTimeVarying(false);x.setValue(100,true);}
  var sc=sh(main);sc.setTimeVarying(false);sc.setTimeVarying(true);
  var fr=[ps,pe];for(var m=0;m<2;m++){var kt=T(pin+fr[m]-ps);sc.addKey(kt);sc.setValueAtKey(kt,ST-R*(fr[m]-b0),true);}
  o.push(c.name+" "+ps+"-"+pe+": "+tfs.length+" Transform(s); extra->100; main "+(ST-R*(ps-b0)).toFixed(2)+" -> "+(ST-R*(pe-b0)).toFixed(2));}}
return o.join("\n");})();
