/* 103_effect_params.jsx — ARGS {seq, track (0-based), start, fx (effect display name), set:{param:value} optional}.
   Lists (and sets static) params of one effect on the clip at `start`, focused project. Refuses animated params. L7 "reduce CA" 10%: VR Chromatic Aberrations Red -2 -> -1.8, Blue 1 -> 0.9. */
var a=ARGS, seq=null, i; for(i=0;i<app.project.sequences.numSequences;i++) if(app.project.sequences[i].name===a.seq) seq=app.project.sequences[i];
var tpf=Number(seq.timebase), tr=seq.videoTracks[a.track], cl=null, o=[];
for(i=0;i<tr.clips.numItems;i++) if(Math.round(Number(tr.clips[i].start.ticks)/tpf)===a.start) cl=tr.clips[i];
if(!cl) throw new Error("no clip");
for(var k=0;k<cl.components.numItems;k++){var c=cl.components[k]; if(c.displayName!==a.fx) continue;
 for(i=0;i<c.properties.numItems;i++){var p=c.properties[i], v; try{v=p.getValue();}catch(e){v="?";}
  if(a.set && a.set.hasOwnProperty(p.displayName)){ if(p.isTimeVarying()) throw new Error("animated: "+p.displayName); p.setValue(a.set[p.displayName],true); o.push("SET "+p.displayName+" "+v+" -> "+p.getValue()); }
  else o.push(i+" "+p.displayName+" = "+v+(p.isTimeVarying()?" (animated)":"")); }}
cl.name+" "+a.start+"\n"+o.join("\n");
