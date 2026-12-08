// $.global.__TA={so,grp,out,layer?}: export the group's "Paper texture" alone as PNG (alpha = coverage)
var TA=$.global.__TA, d=BP.doc(TA.so), nd=d.duplicate("texdup", false); app.activeDocument=nd;
for(var i=0;i<nd.layers.length;i++) nd.layers[i].visible=false;
var g=nd.layerSets.getByName(TA.grp); g.visible=true; for(var i=0;i<g.layers.length;i++) g.layers[i].visible=(g.layers[i].name==(TA.layer||"Paper texture"));
var t=L4.find(g,TA.layer||"Paper texture"); t.blendMode=BlendMode.NORMAL;
var po=new PNGSaveOptions(); nd.saveAs(new File(L4.S+"r/"+TA.out), po, true); nd.close(SaveOptions.DONOTSAVECHANGES); TA.out
