/* 93_move_nest_clip.jsx — ARGS {nest, layer:"V5", start, to, enable?} move the clip starting at `start` on a nest layer so it starts at `to` (keys+masks ride along) */
(function(){var a=ARGS,seq=null,i;for(i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===a.nest)seq=app.project.sequences[i];
if(!seq)throw new Error("no nest");if(/L1 16$/.test(a.nest))throw new Error("template");
var tpf=Number(seq.timebase),tr=seq.videoTracks[Number(a.layer.substr(1))-1],c=null;function F(t){return Math.round(Number(t.ticks)/tpf);}
for(i=0;i<tr.clips.numItems;i++)if(F(tr.clips[i].start)===a.start)c=tr.clips[i];if(!c)throw new Error("no clip at "+a.start);
var t=new Time();t.ticks=String((a.to-a.start)*tpf);c.move(t);if(a.enable!==undefined)c.disabled=!a.enable;
return a.nest+" "+a.layer+" now "+F(c.start)+"-"+F(c.end)+" in "+F(c.inPoint)+" disabled "+c.disabled;})();
