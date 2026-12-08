/* 80_bg_lead_in.jsx — after a plate swap (Replace With Clip resets both pieces to in 0). L1 track 11 (index 10), nest zoom 125 -> 100 over 1399 f.
   Piece B (start b, in 0) Transform -> static 100; piece A (start a, in 0) Transform keyed so the visible zoom
   runs linearly into B's start (125), then B zooms on with the nest. Never scales below 100, so no plate edge shows. ARGS {seq, a, b, end, step} */
(function(){var a=ARGS,s=null,i,o=[];for(i=0;i<app.project.sequences.numSequences;i++)if(app.project.sequences[i].name===a.seq)s=app.project.sequences[i];
var tpf=Number(s.timebase),vt=s.videoTracks[10];function F(t){return Math.round(Number(t.ticks)/tpf);}function T(f){var t=new Time();t.ticks=String(Math.round(f*tpf));return t;}
function piece(st){for(var m=0;m<vt.clips.numItems;m++)if(F(vt.clips[m].start)===st)return vt.clips[m];return null;}
function scl(c){var tf=c.components[2];if(tf.displayName!=="Transform")return null;var sc=null;for(var j=0;j<tf.properties.numItems;j++){var p=tf.properties[j];if(p.displayName==="Uniform Scale")p.setValue(true,true);if(/Scale Height|^Scale$/.test(p.displayName))sc=p;}return sc;}
var r=25/1399, nz=function(src){return Math.max(100,125-r*src);};
// B: static 100
var B=piece(a.b),sb=scl(B);if(sb){sb.setTimeVarying(false);sb.setValue(100,true);o.push("B Transform -> 100 static");}
// A: add Transform if missing
var A=piece(a.a);if(!scl(A)){app.enableQE();var qt=qe.project.getActiveSequence().getVideoTrackAt(10);for(i=0;i<qt.numItems;i++){var it=qt.getItemAt(i);if(it.type!=="Empty"&&Math.abs(Number(it.start.secs)*254016000000/tpf-a.a)<0.5){it.addVideoEffect(qe.project.getVideoEffectByName("Transform"));break;}}A=piece(a.a);}
var sa=scl(A);if(!sa)throw new Error("no Transform on A");
var lenA=a.b-a.a,lenB=a.end-a.b,startZ=125+r*lenA; // desired(d)=startZ - r*d over A, meets 125 at B start
sa.setTimeVarying(false);sa.setTimeVarying(true);var fr=[];for(var f=0;f<lenA;f+=a.step)fr.push(f);fr.push(lenA);
for(i=0;i<fr.length;i++){var d=fr[i],v=(startZ-r*d)/nz(d)*100;sa.addKey(T(d));sa.setValueAtKey(T(d),v,true);}
o.push("A Transform "+((startZ)/125*100).toFixed(2)+" -> 100 ("+fr.length+" keys); visible "+startZ.toFixed(1)+" -> 125 -> "+(125-r*lenB).toFixed(1));
return "OK\n"+o.join("\n");})();
