// pr_bump_selects.jsx (standard Super Duper step A5): in the B-Roll master, move the chosen nests in "B-Roll - Selects <L>" from V1 up to V2 (same time/in/out/Motion), removing dropped audio.
// Set $.global.__SELSEQ, __SEL=[names], and ALWAYS __FROM/__TO (0-based; globals persist between runs). Runs standalone via `pr-run`.
// Move the selected nests in "B-Roll - Selects <L>" from V1 to V2 (same time, in/out, Motion). $.global.__SEL = ["BC_42",...], __SELSEQ
var B=null;for(var i=0;i<app.projects.numProjects;i++)if(app.projects[i].name.indexOf($.global.__BRPROJ || "B-ROLL_MASTER")>=0)B=app.projects[i];
var S=null;for(var j=0;j<B.sequences.numSequences;j++)if(B.sequences[j].name==$.global.__SELSEQ)S=B.sequences[j];
B.openSequence(S.sequenceID);
function ac(s){var a=[];for(var i=0;i<s.audioTracks.numTracks;i++)a.push(s.audioTracks[i].clips.numItems);return a.join(",");}
function mot(c){var o={};for(var k=0;k<c.components.numItems;k++){var cp=c.components[k];if(cp.displayName!="Motion")continue;for(var m=0;m<cp.properties.numItems;m++){var p=cp.properties[m];o[p.displayName]=p;}}return o;}
var V1=S.videoTracks[$.global.__FROM||0],V2=S.videoTracks[$.global.__TO==null?1:$.global.__TO],a0=ac(S),log=[];
var aSnap={};for(var t=0;t<S.audioTracks.numTracks;t++)for(var i=0;i<S.audioTracks[t].clips.numItems;i++){var x=S.audioTracks[t].clips[i];aSnap[t+"|"+x.start.ticks+"|"+x.name]=1;}
var want={};for(var k=0;k<$.global.__SEL.length;k++)want[$.global.__SEL[k]]=1;
var jobs=[];for(var i=0;i<V1.clips.numItems;i++){var c=V1.clips[i];if(want[c.name])jobs.push(c);}
for(var k=0;k<jobs.length;k++){var c=jobs[k],pi=c.projectItem,st=c.start.ticks,en=c.end.ticks,inT=c.inPoint.seconds,outT=c.outPoint.seconds,nm=c.name;
  var M=mot(c),sc=M["Scale"]?M["Scale"].getValue():null,ps=M["Position"]?M["Position"].getValue():null;
  pi.setInPoint(inT,4);pi.setOutPoint(outT,4);
  var t=new Time();t.ticks=st;V2.overwriteClip(pi,t);
  var n=null;for(var i=0;i<V2.clips.numItems;i++)if(V2.clips[i].start.ticks==st)n=V2.clips[i];
  try{pi.clearInPoint();pi.clearOutPoint();}catch(e){}
  if(!n){log.push(nm+" NOT PLACED");continue;}
  var e=new Time();e.ticks=en;n.end=e;var N=mot(n);if(sc!=null)N["Scale"].setValue(sc,1);if(ps!=null)N["Position"].setValue(ps,1);
  c.remove(false,false);
  log.push(nm+" V1->V2 "+n.start.seconds.toFixed(2)+"-"+n.end.seconds.toFixed(2)+" in "+n.inPoint.seconds.toFixed(2)+" (was "+inT.toFixed(2)+")");}
for(var t=0;t<S.audioTracks.numTracks;t++)for(var i=S.audioTracks[t].clips.numItems-1;i>=0;i--){var x=S.audioTracks[t].clips[i];if(!aSnap[t+"|"+x.start.ticks+"|"+x.name]){log.push("removed dropped audio A"+(t+1)+" "+x.name);x.remove(false,false);}}
log.push("audio "+a0+" -> "+ac(S)+"; V1="+V1.clips.numItems+" V2="+V2.clips.numItems);
log.join("\n");
