(function(){var s=null,i;for(i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===ARGS.seq)s=app.project.sequences[i];
var t=Number(s.timebase),tr=s.videoTracks[(ARGS.track||4)-1],c=null;
for(i=0;i<tr.clips.numItems;i++)if(Math.round(tr.clips[i].start.ticks/t)===ARGS.start)c=tr.clips[i];
if(!c)return"no clip at "+ARGS.start; if(ARGS.track&&ARGS.track!==4){} else if(!/\.(tiff?|jpe?g|png)$/i.test(c.name))return"REFUSED not an image: "+c.name;
var n=c.name;c.remove(false,false);return "removed timeline clip V"+(ARGS.track||4)+" "+ARGS.start+" "+n+" (project item kept)";})();
