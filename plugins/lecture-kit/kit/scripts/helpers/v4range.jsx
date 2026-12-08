(function(){var s=app.project.activeSequence,t=Number(s.timebase),o=[];for(var k=0;k<s.videoTracks.numTracks;k++){var tr=s.videoTracks[k];for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i],a=Math.round(c.start.ticks/t),b=Math.round(c.end.ticks/t);if(b>ARGS.a&&a<ARGS.b&&k!==0)o.push("V"+(k+1)+" "+a+"-"+b+" "+c.name.substr(0,60)+(c.disabled?"[off]":""));}}
var tr=s.videoTracks[0];for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i],a=Math.round(c.start.ticks/t),b=Math.round(c.end.ticks/t);if(b>ARGS.a&&a<ARGS.b)o.push("V1 "+a+"-"+b+(c.disabled?" [off]":" cam"));}
return o.join("\n");})();
