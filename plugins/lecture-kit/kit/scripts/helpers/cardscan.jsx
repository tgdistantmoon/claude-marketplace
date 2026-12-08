(function(){var o=[];
for(var i=0;i<app.project.sequences.numSequences;i++){var s=app.project.sequences[i];if(!/^Text - L3 (1[2-9]|2\d|13b)$/.test(s.name))continue;
 var t=Number(s.timebase);function F(x){return Math.round(Number(x.ticks)/t);}
 var line=[s.name];
 for(var k=1;k<s.videoTracks.numTracks;k++){var tr=s.videoTracks[k];if(k===7)continue;
  for(var j=0;j<tr.clips.numItems;j++){var c=tr.clips[j];if(c.disabled)continue;var ks="";
   try{var op=c.components[0];for(var p=0;p<op.properties.numItems;p++){var pr=op.properties[p];if(pr.displayName==="Opacity"&&pr.isTimeVarying()){var kk=pr.getKeys();for(var q=0;q<kk.length;q++){ks+=Math.round((kk[q].seconds*254016000000- Number(c.inPoint.ticks)+Number(c.start.ticks))/t)+"="+Math.round(pr.getValueAtKey(kk[q]))+" ";}}}}catch(e){ks+="?"}
   line.push("V"+(k+1)+" "+F(c.start)+"-"+F(c.end)+" ["+ks+"]");}}
 o.push(line.join(" | "));}
return o.sort().join("\n");})();
