/* 104_dump_stills.jsx — see PROCESSES.md "Swap a title sequence's imagery" (MON01, 2026-12-11). */
(function () {
  var seq = app.project.activeSequence, tpf = Number(seq.timebase), o = [];
  function F(t){return Math.round(Number(t.ticks)/tpf);}
  for (var t=0;t<seq.videoTracks.numTracks;t++){var tr=seq.videoTracks[t];
    for (var c=0;c<tr.clips.numItems;c++){var cl=tr.clips[c],pi=cl.projectItem,p="",fx=[],keyed=[];
      try{p=pi.getMediaPath();}catch(e){}
      for(var q=0;q<cl.components.numItems;q++){var cm=cl.components[q];fx.push(cm.displayName);
        for(var r=0;r<cm.properties.numItems;r++){try{if(cm.properties[r].isTimeVarying())keyed.push(cm.displayName+"."+cm.properties[r].displayName);}catch(e){}}}
      var sc="",ps="";try{var m=cl.components[1];for(var r=0;r<m.properties.numItems;r++){if(m.properties[r].displayName=="Scale")sc=m.properties[r].getValue();if(m.properties[r].displayName=="Position")ps=m.properties[r].getValue();}}catch(e){}
      var vi="";try{var md=pi.getProjectMetadata();var mm=md.match(/VideoInfo>([^<]*)</);if(mm)vi=mm[1];}catch(e){}
      o.push(["V"+(t+1),F(cl.start),F(cl.end),F(cl.inPoint),cl.name,cl.disabled?"DIS":"",vi,"sc="+sc,"pos="+ps,"fx="+fx.join("|"),"keys="+keyed.join("|"),p].join("\t"));}}
  return o.join("\n");
})();
