(function(){var s=app.project.activeSequence,t=Number(s.timebase),tr=s.videoTracks[3],o=[];
for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i],a=Math.round(c.start.ticks/t);if(a<ARGS.a||a>ARGS.b)continue;
var m=null;for(var k=0;k<c.components.numItems;k++)if(c.components[k].displayName==="Motion")m=c.components[k];
var pos=m.properties[0].getValue(),sc=m.properties[1].getValue();o.push(a+" "+c.name.substr(0,40)+" pos "+pos+" scale "+sc+""+" path "+c.projectItem.getMediaPath());}
return "OK\n"+o.join("\n");})();
