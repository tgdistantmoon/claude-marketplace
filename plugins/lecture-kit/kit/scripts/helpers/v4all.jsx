(function(){var s=null;for(var i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===ARGS.seq)s=app.project.sequences[i];
var t=Number(s.timebase),o=[];function F(x){return Math.round(Number(x.ticks)/t);}
var tr=s.videoTracks[3];for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i];o.push(F(c.start)+"\t"+F(c.end)+"\t"+c.name);}
return o.join("\n");})();
