/* 102_save_project.jsx — ARGS {project (name prefix)}. Saves that open project. Save after each finished batch: Premiere crashed mid-run once (L7/L8). */
var P=null; for(var i=0;i<app.projects.numProjects;i++) if(app.projects[i].name.indexOf(ARGS.project)===0) P=app.projects[i];
P.save(); "saved "+P.name;
