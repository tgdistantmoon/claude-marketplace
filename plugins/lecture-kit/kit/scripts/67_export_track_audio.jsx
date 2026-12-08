/* 67_export_track_audio.jsx — READ-ONLY in effect. ARGS {from, to (frames), tracks:[5] (1-based audio tracks to hear), out}
   Renders the lecture's audio between `from` and `to` with every other audio track muted, to a WAV (Wave48mono16 preset).
   Restores the sequence in/out points and every track's mute state afterwards. Used to check music joins by ear/level. */
(function () {
    var a = ARGS, seq = app.project.activeSequence, tpf = Number(seq.timebase), at = seq.audioTracks, i;
    var oldIn = seq.getInPointAsTime(), oldOut = seq.getOutPointAsTime(), mutes = [];
    for (i = 0; i < at.numTracks; i++) { mutes.push(at[i].isMuted()); var keep = false; for (var k = 0; k < a.tracks.length; k++) if (a.tracks[k] - 1 === i) keep = true; at[i].setMute(keep ? 0 : 1); }
    var preset = "/Applications/Adobe Premiere Pro 2026/Adobe Premiere Pro 2026.app/Contents/Settings/EncoderPresets/Wave48mono16.epr", r;
    try {
        seq.setInPoint(a.from * tpf / 254016000000); seq.setOutPoint(a.to * tpf / 254016000000);
        r = seq.exportAsMediaDirect(a.out, preset, 1);
    } finally {
        for (i = 0; i < at.numTracks; i++) at[i].setMute(mutes[i] ? 1 : 0);
        seq.setInPoint(oldIn.seconds); seq.setOutPoint(oldOut.seconds);
    }
    return "export: " + r + " -> " + a.out;
})();
