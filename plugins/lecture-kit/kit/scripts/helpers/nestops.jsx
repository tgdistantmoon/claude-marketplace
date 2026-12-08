/* ARGS {seq, back, ops:[{op:"in",track,start,in} | {op:"move",track,start,d} | {op:"razor",track,at} | {op:"en",track,start,on} | {op:"end",track,start,end}]}
   track = "V5" etc. No keyframes touched. */
(function(){var a=ARGS,o=[],seq=null,back=null,i,k;
for(i=0;i<app.project.sequences.numSequences;i++){var s=app.project.sequences[i];if(s.name===a.seq)seq=s;if(s.name===a.back)back=s;}
if(!seq)throw new Error("seq");var tpf=Number(seq.timebase);
function F(t){return Math.round(Number(t.ticks)/tpf);}function T(f){var t=new Time();t.ticks=String(Math.round(f*tpf));return t;}
function tc(f){var s=Math.floor(f/24),fr=f%24;function p(n){return(n<10?"0":"")+n;}return p(Math.floor(s/3600))+":"+p(Math.floor(s/60)%60)+":"+p(s%60)+":"+p(fr);}
function ti(n){return Number(n.substr(1))-1;}
function at(tr,st){var t=seq.videoTracks[ti(tr)];for(var k=0;k<t.clips.numItems;k++)if(F(t.clips[k].start)===st)return t.clips[k];throw new Error("no "+tr+" clip at "+st);}
app.project.openSequence(seq.sequenceID);app.enableQE();var q=qe.project.getActiveSequence();
for(i=0;i<a.ops.length;i++){var p=a.ops[i],c;
 if(p.op==="in"){c=at(p.track,p.start);var oi=F(c.inPoint),oo=F(c.outPoint),d=p["in"]-oi;
   if(d>0){c.outPoint=T(oo+d);c=at(p.track,p.start);c.inPoint=T(oi+d);}else{c.inPoint=T(oi+d);c=at(p.track,p.start);c.outPoint=T(oo+d);}
   c=at(p.track,p.start);o.push(p.track+" "+F(c.start)+"-"+F(c.end)+" in "+oi+" -> "+F(c.inPoint));}
 else if(p.op==="move"){c=at(p.track,p.start);c.move(T(p.d));c=at(p.track,p.start+p.d);o.push(p.track+" moved to "+F(c.start)+"-"+F(c.end)+" in "+F(c.inPoint));}
 else if(p.op==="razor"){q.getVideoTrackAt(ti(p.track)).razor(tc(p.at));c=at(p.track,p.at);o.push(p.track+" razored at "+p.at);}
 else if(p.op==="end"){c=at(p.track,p.start);c.end=T(p.end);c=at(p.track,p.start);o.push(p.track+" "+F(c.start)+"-"+F(c.end)+" end set");}
 else if(p.op==="en"){c=at(p.track,p.start);c.disabled=!p.on;o.push(p.track+" "+p.start+(p.on?" enabled":" disabled"));}
}
if(back)app.project.openSequence(back.sequenceID);return "OK\n"+o.join("\n");})();
