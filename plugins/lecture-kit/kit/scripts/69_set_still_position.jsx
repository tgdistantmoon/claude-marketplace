/* 69_set_still_position.jsx — ARGS {seq, items:[{start, y}]}  Sets Motion Position [0.5, y] (static) on the V4 clip starting at each `start`. Refuses keyed Position. y = 0.5 + (0.5 - f) * scaledHeight / 2160 centres image fraction f (0 = top); keep |y - 0.5| <= (scaledHeight - 2160) / 4320 so no edge shows. */
(function(){var s=null,i,o=[];for(i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===ARGS.seq)s=app.project.sequences[i];
var t=Number(s.timebase),tr=s.videoTracks[3];
for(var n=0;n<ARGS.items.length;n++){var it=ARGS.items[n],c=null;
 for(i=0;i<tr.clips.numItems;i++)if(Math.round(tr.clips[i].start.ticks/t)===it.start)c=tr.clips[i];
 if(!c){o.push("no clip "+it.start);continue;}
 var mo=c.components[1];for(i=0;i<mo.properties.numItems;i++){var p=mo.properties[i];if(p.displayName==="Position"){if(p.isTimeVarying()){o.push("REFUSED keyed "+c.name);break;}var old=p.getValue();p.setValue([0.5,it.y],true);o.push(it.start+" "+c.name.substr(0,40)+" y "+old[1]+" -> "+it.y);}}}
return o.join("\n");})();
