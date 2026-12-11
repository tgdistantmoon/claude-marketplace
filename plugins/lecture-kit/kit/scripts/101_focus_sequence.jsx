/* 101_focus_sequence.jsx — ARGS {project (name prefix), seq}. Opens `seq` from another open project, which makes that project's
   the focused one (app.project). Use before any editing script when several projects are open (NAR01 L7/L8, 2026-12-09). */
var P=null,i; for(i=0;i<app.projects.numProjects;i++) if(app.projects[i].name.indexOf(ARGS.project)===0) P=app.projects[i];
var s=null; for(i=0;i<P.sequences.numSequences;i++) if(P.sequences[i].name===ARGS.seq) s=P.sequences[i];
P.openSequence(s.sequenceID);
"now app.project="+app.project.name+" active="+(app.project.activeSequence?app.project.activeSequence.name:"none");
