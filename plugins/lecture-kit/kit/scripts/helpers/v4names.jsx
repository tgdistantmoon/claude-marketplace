(function(){var s=app.project.activeSequence,t=Number(s.timebase),tr=s.videoTracks[3],o=[];
for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i],p="";try{p=c.projectItem.getMediaPath();}catch(e){p=c.name;}
var f=Math.round(c.start.ticks/t),x=Math.floor(f/24);o.push(Math.floor(x/60)+":"+("0"+x%60).slice(-2)+"  "+p.split("/").pop().substr(0,90));}
return o.join("\n");})();
