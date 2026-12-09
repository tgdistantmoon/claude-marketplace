/* 89_set_still_motion.jsx — ARGS {seq, track:4, items:[{start, scale?, pos?:[x,y]}]}  Sets static Motion Scale and/or Position on
   the clip starting at each `start` (active sequence). Skips keyed properties. Framing close-ups/reframes of stills. (L2, 2026-12-08) */
(function(){var s=app.project.activeSequence;if(s.name!==ARGS.seq)throw new Error("active is "+s.name);var t=Number(s.timebase),tr=s.videoTracks[(ARGS.track||4)-1],o=[];
for(var n=0;n<ARGS.items.length;n++){var it=ARGS.items[n],c=null;
for(var i=0;i<tr.clips.numItems;i++)if(Math.round(Number(tr.clips[i].start.ticks)/t)===it.start)c=tr.clips[i];
if(!c){o.push("no clip "+it.start);continue;}var m=null;for(var q=0;q<c.components.numItems;q++)if(c.components[q].displayName==="Motion")m=c.components[q];
for(var p=0;p<m.properties.numItems;p++){var pr=m.properties[p];if(pr.isTimeVarying()){continue;}
if(pr.displayName==="Scale"&&it.scale)pr.setValue(it.scale,true);if(pr.displayName==="Position"&&it.pos)pr.setValue(it.pos,true);}
o.push(c.name.substr(0,40)+" "+it.start+" scale "+it.scale+" pos "+it.pos);}return o.join("\n");})();
