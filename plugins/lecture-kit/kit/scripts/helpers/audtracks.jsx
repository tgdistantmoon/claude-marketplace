(function(){var s=app.project.activeSequence,t=Number(s.timebase),o=["seq "+s.name+" end "+Math.round(s.end/ (t/254016000000*254016000000) )];
function F(x){return Math.round(Number(x.ticks)/t);}
o=["seq "+s.name];
for(var k=0;k<s.audioTracks.numTracks;k++){var tr=s.audioTracks[k],n=tr.clips.numItems,first="",last="";
 if(n){var c0=tr.clips[0],c1=tr.clips[n-1];first=F(c0.start)+" "+c0.name.substr(0,50);last=F(c1.end)+" "+c1.name.substr(0,50);}
 o.push("A"+(k+1)+" clips "+n+(n?" | first "+first+" | last ends "+last:""));}
for(var k=0;k<s.videoTracks.numTracks;k++){var tr=s.videoTracks[k],n=tr.clips.numItems;if(!n){o.push("V"+(k+1)+" empty");continue;}
 var c0=tr.clips[0],c1=tr.clips[n-1];o.push("V"+(k+1)+" clips "+n+" | first "+F(c0.start)+" "+c0.name.substr(0,40)+" | last "+F(c1.start)+"-"+F(c1.end)+" "+c1.name.substr(0,40));}
return "OK\n"+o.join("\n");})();
