// Read-only: A1 clip layout signature of named sequences. ARGS {seqs:[...]}
(function(){var a=ARGS,o=[],i,k;for(var q=0;q<a.seqs.length;q++){var s=null;for(i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===a.seqs[q])s=app.project.sequences[i];
if(!s){o.push(a.seqs[q]+": not found");continue;}var tb=Number(s.timebase),tr=s.audioTracks[0],sig=[];
for(k=0;k<tr.clips.numItems;k++){var c=tr.clips[k];sig.push(Math.round(Number(c.start.ticks)/tb)+"-"+Math.round(Number(c.end.ticks)/tb)+"@"+Math.round(Number(c.inPoint.ticks)/tb));}
o.push(a.seqs[q]+" A1 "+tr.clips.numItems+" clips: "+sig.join(","));}return o.join("\n");})();
