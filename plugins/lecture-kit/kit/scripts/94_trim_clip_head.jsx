/* 94_trim_clip_head.jsx — ARGS {track(1-based), start, newStart, fixIn} set clip start later; optionally then advance in point by the same amount */
(function(){var s=app.project.activeSequence,t=Number(s.timebase),tr=s.videoTracks[ARGS.track-1],c=null;function F(x){return Math.round(Number(x.ticks)/t);}
for(var i=0;i<tr.clips.numItems;i++)if(F(tr.clips[i].start)===ARGS.start)c=tr.clips[i];if(!c)throw new Error("no clip");
var in0=F(c.inPoint),d=ARGS.newStart-ARGS.start,n=new Time();n.ticks=String(ARGS.newStart*t);c.start=n;
var r="after start: "+F(c.start)+"-"+F(c.end)+" in "+F(c.inPoint);
if(ARGS.fixIn&&F(c.inPoint)===in0){var m=new Time();m.ticks=String((in0+d)*t);c.inPoint=m;r+=" | after in: "+F(c.start)+"-"+F(c.end)+" in "+F(c.inPoint);}
return r;})();
