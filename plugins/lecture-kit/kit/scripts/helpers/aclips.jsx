(function(){var s=app.project.activeSequence,t=Number(s.timebase),o=[];function F(x){return Math.round(Number(x.ticks)/t);}
for(var k=0;k<s.audioTracks.numTracks;k++){var tr=s.audioTracks[k];for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i];if(k>0)o.push("A"+(k+1)+" "+F(c.start)+"-"+F(c.end)+" in "+F(c.inPoint)+" "+c.name+" | "+(c.projectItem?c.projectItem.getMediaPath():""));}}
return o.join("\n");})();
