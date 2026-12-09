/* 95_select_stack_range.jsx — ARGS {from, to, offset, first:8, last:12} select clips on tracks first..last starting in [from,to); playhead from+offset; target first */
(function(){var a=ARGS,seq=app.project.activeSequence,vt=seq.videoTracks,tpf=Number(seq.timebase),cl=[],s0=1e12,e0=0,o=[];
function F(t){return Math.round(Number(t.ticks)/tpf);}
for(var t=a.first;t<=a.last;t++)for(var j=0;j<vt[t].clips.numItems;j++){var c=vt[t].clips[j],s=F(c.start);if(s>=a.from&&s<a.to){cl.push(c);s0=Math.min(s0,s);e0=Math.max(e0,F(c.end));}}
for(t=a.first;t<=a.last;t++)for(j=0;j<vt[t].clips.numItems;j++){var x=vt[t].clips[j];if(F(x.start)<e0+a.offset&&F(x.end)>s0+a.offset)throw new Error("V"+(t+1)+" occupied by "+x.name+" "+F(x.start));}
var sel=seq.getSelection();for(var i=0;sel&&i<sel.length;i++)sel[i].setSelected(false,true);
for(i=0;i<cl.length;i++){cl[i].setSelected(true,true);}
seq.setPlayerPosition(String((s0+a.offset)*tpf));
for(t=0;t<vt.numTracks;t++)vt[t].setTargeted(t===a.first,true);for(t=0;t<seq.audioTracks.numTracks;t++)seq.audioTracks[t].setTargeted(false,true);
return "selected "+cl.length+" clips "+s0+"-"+e0+" playhead "+(s0+a.offset);})();
