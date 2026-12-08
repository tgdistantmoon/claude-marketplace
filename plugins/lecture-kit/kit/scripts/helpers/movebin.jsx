// Move a project item (by exact name) into a bin path. ARGS {name, binPath:[...]}
(function(){var a=ARGS,it=null,b=app.project.rootItem,i,k;
function find(p){for(var i=0;i<p.children.numItems;i++){var c=p.children[i];if(c.name===a.name&&c.type!==2)return c;if(c.type===2){var r=find(c);if(r)return r;}}return null;}
it=find(app.project.rootItem);if(!it)throw new Error("item not found");
for(k=0;k<a.binPath.length;k++){var nb=null;for(i=0;i<b.children.numItems;i++)if(b.children[i].type===2&&b.children[i].name===a.binPath[k])nb=b.children[i];if(!nb)throw new Error("bin not found: "+a.binPath[k]);b=nb;}
it.moveBin(b);return "moved '"+a.name+"' to "+a.binPath.join(" / ");})();
