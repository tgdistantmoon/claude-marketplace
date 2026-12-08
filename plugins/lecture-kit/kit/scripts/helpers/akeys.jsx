/* ARGS {track, a, b} list audio clips in range with Level keys and mute state */
(function(){var s=app.project.activeSequence,t=Number(s.timebase),o=[];function F(x){return Math.round(Number(x.ticks)/t);}
for(var k=0;k<s.audioTracks.numTracks;k++)o.push("A"+(k+1)+" muted="+s.audioTracks[k].isMuted());
var tr=s.audioTracks[ARGS.track-1];
for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i];if(F(c.end)<ARGS.a||F(c.start)>ARGS.b)continue;
 var line="A"+ARGS.track+" "+F(c.start)+"-"+F(c.end)+" "+c.name;
 for(var q=0;q<c.components.numItems;q++){var cp=c.components[q];for(var p=0;p<cp.properties.numItems;p++){var pr=cp.properties[p];
  if(pr.displayName!=="Level")continue;
  if(pr.isTimeVarying()){var ks=pr.getKeys();for(var z=0;z<ks.length;z++)line+=" | key "+(F(c.start)+Math.round((Number(ks[z].ticks)-Number(c.inPoint.ticks))/t))+"="+pr.getValueAtKey(ks[z]).toFixed(4);}
  else line+=" | level "+pr.getValue();}}
 o.push(line);}
return o.join("\n");})();
