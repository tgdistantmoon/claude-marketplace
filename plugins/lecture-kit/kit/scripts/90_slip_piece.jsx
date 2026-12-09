/* 90_slip_piece.jsx — ARGS {tracks:[0-based], start, end, k, dryRun}  Slips the clip starting at `start` (must end at `end`) by
   k source frames (in point + k; start/end kept), so its content plays k frames EARLIER. Used after 48 (razor) to move a card change
   inside a text nest earlier without touching keys or masks: razor in the incoming card hold, slip the LEFT piece. (L2, 2026-12-08) */
(function(){var s=app.project.activeSequence,t=Number(s.timebase),o=[];function F(x){return Math.round(Number(x.ticks)/t);}function T(f){var x=new Time();x.ticks=String(Math.round(f*t));return x;}
for(var k=0;k<ARGS.tracks.length;k++){var tr=s.videoTracks[ARGS.tracks[k]],c=null;for(var i=0;i<tr.clips.numItems;i++)if(F(tr.clips[i].start)===ARGS.start)c=tr.clips[i];
if(!c)throw new Error("no clip at "+ARGS.start+" on V"+(ARGS.tracks[k]+1));var e=F(c.end),inn=F(c.inPoint);if(F(c.end)!==ARGS.end)throw new Error("end mismatch "+e);
if(ARGS.dryRun){o.push("V"+(ARGS.tracks[k]+1)+" "+ARGS.start+"-"+e+" in "+inn+" -> "+(inn+ARGS.k));continue;}
c.inPoint=T(inn+ARGS.k);for(i=0;i<tr.clips.numItems;i++)if(F(tr.clips[i].start)===ARGS.start)c=tr.clips[i];if(F(c.end)!==e){c.end=T(e);}
for(i=0;i<tr.clips.numItems;i++)if(F(tr.clips[i].start)===ARGS.start)c=tr.clips[i];o.push("V"+(ARGS.tracks[k]+1)+" "+F(c.start)+"-"+F(c.end)+" in "+F(c.inPoint));}
return o.join("\n");})();
