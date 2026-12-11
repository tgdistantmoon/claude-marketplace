/* 96_build_string_out.jsx — ARGS {seq, nest, nestID?, takes:[[label,s,e]], gap, dryRun}  (nestID = sequenceID, use when two nests share a name) rebuild seq as a string-out of nest ranges */
(function(){var a=ARGS,seq=null,nest=null,i;for(i=0;i<app.project.sequences.numSequences;i++){var q=app.project.sequences[i];if(q.name===a.seq)seq=q;if(a.nestID?q.sequenceID===a.nestID:q.name===a.nest)nest=q;}
if(!seq||!nest)throw new Error("missing seq/nest");if(!/Copy/.test(a.seq))throw new Error("only the copy");
var tpf=Number(seq.timebase),FPS=254016000000/tpf,pi=nest.projectItem,o=[];
if(a.dryRun){var t=0;for(i=0;i<a.takes.length;i++){o.push(t+" "+a.takes[i][0]);t+=a.takes[i][2]-a.takes[i][1]+a.gap;}return o.join("\n");}
app.project.openSequence(seq.sequenceID);
var k,tr;for(k=0;k<seq.videoTracks.numTracks;k++){tr=seq.videoTracks[k];while(tr.clips.numItems)tr.clips[0].remove(false,false);}
for(k=0;k<seq.audioTracks.numTracks;k++){tr=seq.audioTracks[k];while(tr.clips.numItems)tr.clips[0].remove(false,false);}
var oin=pi.getInPoint(),oout=pi.getOutPoint(),pos=0;
for(i=0;i<a.takes.length;i++){var tk=a.takes[i];pi.setInPoint(tk[1]/FPS,4);pi.setOutPoint(tk[2]/FPS,4);
 seq.videoTracks[0].overwriteClip(pi,pos/FPS);var m=seq.markers.createMarker(pos/FPS);m.name=tk[0];m.comments="camera nest "+tk[1]+"-"+tk[2];
 pos+=tk[2]-tk[1]+a.gap;}
pi.setInPoint(oin.seconds,4);pi.setOutPoint(oout.seconds,4);
var v=seq.videoTracks[0];for(i=0;i<v.clips.numItems;i++){var c=v.clips[i];o.push("V1 "+Math.round(Number(c.start.ticks)/tpf)+"-"+Math.round(Number(c.end.ticks)/tpf)+" in "+Math.round(Number(c.inPoint.ticks)/tpf));}
o.push("A1 clips "+seq.audioTracks[0].clips.numItems);return o.join("\n");})();
