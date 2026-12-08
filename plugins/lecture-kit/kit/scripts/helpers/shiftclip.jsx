(function(){var a=ARGS,seq=null,i;for(i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===a.nest)seq=app.project.sequences[i];
var tpf=Number(seq.timebase),tr=seq.videoTracks[Number(a.layer.substr(1))-1],clip=null;
for(i=0;i<tr.clips.numItems;i++)if(Math.round(Number(tr.clips[i].start.ticks)/tpf)===a.start)clip=tr.clips[i];if(!clip)throw new Error("no clip at "+a.start);
var txt=null;for(i=0;i<clip.components.numItems;i++)if(clip.components[i].matchName==="AE.ADBE Text")txt=clip.components[i];
var pos=null;for(i=0;i<txt.properties.numItems;i++)if(txt.properties[i].displayName==="Position"){pos=txt.properties[i];break;}
var v=pos.getValue();if(a.dy){pos.setValue([v[0],v[1]+a.dy/2160],true);}var c=pos.getValue();return a.start+" y "+v[1].toFixed(5)+" -> "+c[1].toFixed(5);})();
