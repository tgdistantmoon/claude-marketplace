/* 92_plate_temperature.jsx — ARGS {t, dry}  Sets Lumetri Temperature = t on the V8 "Adjustment Layer" inside every
   "Background Plate - L2 *" nest (skips keyed or hand-set values). Caleb L2 004/008/012 "too blue, more golden": t = 50. */
(function(){var o=[],n=0;for(var i=0;i<app.project.sequences.numSequences;i++){var s=app.project.sequences[i];if(!/^Background Plate - L2 /.test(s.name))continue;
var tr=s.videoTracks[7],cl=null;if(tr)for(var c=0;c<tr.clips.numItems;c++)if(tr.clips[c].name==="Adjustment Layer"&&!tr.clips[c].disabled)cl=tr.clips[c];
if(!cl){o.push("SKIP no V8 adj "+s.name);continue;}var lu=null;for(var q=0;q<cl.components.numItems;q++)if(cl.components[q].displayName==="Lumetri Color")lu=cl.components[q];
if(!lu){o.push("SKIP no lumetri "+s.name);continue;}var pr=lu.properties[14];if(pr.displayName!=="Temperature"){o.push("SKIP param "+s.name);continue;}
var v=pr.getValue();if(pr.isTimeVarying()){o.push("SKIP keyed "+s.name);continue;}
if(v!==0&&v!==30&&v!==70&&v!==ARGS.t){o.push("SKIP custom temp "+v+" "+s.name);continue;}
if(!ARGS.dry)pr.setValue(ARGS.t,true);n++;o.push(s.name+" "+v+" -> "+(ARGS.dry?"(dry)":pr.getValue()));}
return n+" plates\n"+o.join("\n");})();
