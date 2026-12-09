/* 88_place_nest_clip.jsx — ARGS {seq, nest, track, start, end}  Places a sequence (e.g. a lower third "Lower Third Left - monte") on
   video `track` at start..end of the ACTIVE sequence `seq`. Refuses if the track is busy there. A locked track is unlocked for the
   placement and locked again. Removes the audio clips that came with the nest. (L2 024, 2026-12-08) */
(function(){var s=app.project.activeSequence;if(s.name!==ARGS.seq)throw new Error("active is "+s.name);var t=Number(s.timebase),n=null;
for(var i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===ARGS.nest)n=app.project.sequences[i];
var tr=s.videoTracks[ARGS.track-1];for(var c=0;c<tr.clips.numItems;c++){var a=Math.round(Number(tr.clips[c].start.ticks)/t),b=Math.round(Number(tr.clips[c].end.ticks)/t);if(a<ARGS.end&&b>ARGS.start)throw new Error("V"+ARGS.track+" busy "+a+"-"+b);}
var wasL=tr.isLocked();if(wasL)tr.setLocked(0);var before=tr.clips.numItems;tr.overwriteClip(n.projectItem,ARGS.start*t/254016000000);
var p=null;for(c=0;c<tr.clips.numItems;c++)if(Math.round(Number(tr.clips[c].start.ticks)/t)===ARGS.start)p=tr.clips[c];
var e=new Time();e.ticks=String(Math.round(ARGS.end*t));p.end=e;
// remove any audio that came with it
var au="";for(var k=0;k<s.audioTracks.numTracks;k++){var at2=s.audioTracks[k];for(c=at2.clips.numItems-1;c>=0;c--){var x=at2.clips[c];if(x.name===ARGS.nest&&Math.round(Number(x.start.ticks)/t)===ARGS.start){x.remove(false,false);au+=" removed A"+(k+1);}}}
if(wasL)tr.setLocked(1);return (wasL?"(unlocked+relocked) ":"")+p.name+" V"+ARGS.track+" "+Math.round(Number(p.start.ticks)/t)+"-"+Math.round(Number(p.end.ticks)/t)+" clips "+before+"->"+tr.clips.numItems+au;})();
