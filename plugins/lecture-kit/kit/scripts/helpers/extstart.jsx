/* ARGS {seq, start, newStart, tracks} — move clip's start edge (trim), end unchanged */
(function(){var s=null,i,o=[];for(i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===ARGS.seq)s=app.project.sequences[i];
var t=Number(s.timebase);function T(f){var x=new Time();x.ticks=String(Math.round(f*t));return x;}
for(var k=0;k<ARGS.tracks.length;k++){var tr=s.videoTracks[Number(ARGS.tracks[k].substr(1))-1],c=null;
for(i=0;i<tr.clips.numItems;i++)if(Math.round(tr.clips[i].start.ticks/t)===ARGS.start)c=tr.clips[i];
if(!c){o.push(ARGS.tracks[k]+" none");continue;}c.start=T(ARGS.newStart);o.push(ARGS.tracks[k]+" "+Math.round(c.start.ticks/t)+"-"+Math.round(c.end.ticks/t));}
return o.join(" | ");})();
