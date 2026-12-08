(function(){var s=app.project.activeSequence,t=Number(s.timebase),o=[];function F(x){return Math.round(Number(x.ticks)/t);}
for(var k=8;k<13;k++){var tr=s.videoTracks[k];for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i];var a=F(c.start),b=F(c.end);if(b>ARGS.a&&a<ARGS.b)o.push("V"+(k+1)+" "+a+"-"+b+" in "+F(c.inPoint)+" "+c.name+(c.disabled?" DISABLED":""));}}
return o.join("\n");})();
