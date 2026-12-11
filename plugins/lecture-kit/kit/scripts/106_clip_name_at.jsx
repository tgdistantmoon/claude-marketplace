/* 106_clip_name_at.jsx — see PROCESSES.md "Swap a title sequence's imagery" (MON01, 2026-12-11). */
(function(){var s=app.project.activeSequence,tpf=Number(s.timebase),tr=s.videoTracks[ARGS.t];for(var i=0;i<tr.clips.numItems;i++){var c=tr.clips[i];if(Math.round(c.start.ticks/tpf)==ARGS.st)return "NAME="+c.name;}return "NAME=?";})();
