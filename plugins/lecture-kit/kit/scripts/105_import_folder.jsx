/* 105_import_folder.jsx — see PROCESSES.md "Swap a title sequence's imagery" (MON01, 2026-12-11). */
(function(){var root=app.project.rootItem,bin=null,i;for(i=0;i<root.children.numItems;i++)if(root.children[i].name===ARGS.bin)bin=root.children[i];
var dir=new Folder(ARGS.dir),fs=dir.getFiles("MONTS_*.jpg"),paths=[];for(i=0;i<fs.length;i++)paths.push(fs[i].fsName);
var have={};for(i=0;i<bin.children.numItems;i++)have[bin.children[i].name]=1;var todo=[];for(i=0;i<paths.length;i++)if(!have[paths[i].split("/").pop()])todo.push(paths[i]);
if(todo.length)app.project.importFiles(todo,true,bin,false);var n=0;for(i=0;i<bin.children.numItems;i++)if(bin.children[i].name.indexOf("MONTS_")===0){bin.children[i].setColorLabel(7);n++;}
return "imported "+todo.length+", MONTS items in bin "+n;})();
