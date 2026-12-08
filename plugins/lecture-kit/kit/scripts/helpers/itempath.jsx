// Read-only: bin path of project items by exact name. ARGS {names:[...]}
(function(){var a=ARGS,o=[];function walk(it,path){for(var i=0;i<it.children.numItems;i++){var c=it.children[i];
 if(c.type===2)walk(c,path.concat([c.name]));else for(var k=0;k<a.names.length;k++)if(c.name===a.names[k])o.push(c.name+" -> "+path.join(" / "));}}
walk(app.project.rootItem,[]);return o.join("\n");})();
