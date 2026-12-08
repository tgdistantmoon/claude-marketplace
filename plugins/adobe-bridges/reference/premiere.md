# Premiere Pro bridge and ExtendScript notes

## Setup
- Run code with `pr-run file.jsx` or `pr-run -e 'code'` (talks to the CEP panel below over HTTP).
- AE-side equivalent is a **CEP panel** (Premiere has no ScriptUI Panels folder): `<adobe-bridges>/servers/premiere/panel/`
  (manifest, `client/index.html` = Node HTTP server, `host/host.jsx` = `__mcp.run` + JSON serializer).
  Installed copy: `~/Library/Application Support/Adobe/CEP/extensions/com.distantmoon.premiere-mcp-bridge/`
  (user-writable, no sudo). After editing the panel: `<adobe-bridges>/servers/premiere/install-panel.sh`, then close/reopen the panel
  (restart Premiere on first install). Requires CSXS `PlayerDebugMode=1` (already set for CSXS 9–12).
- Comms: HTTP `127.0.0.1:47823`, `POST /eval` / `GET /health`, header `x-mcp-token` = `~/Documents/premiere-mcp-bridge/token`
  (panel creates it). Requests with an `Origin` header are rejected (blocks browser pages).
- Premiere needs **Window > Extensions > MCP Bridge** open (docked is fine; closing the panel stops the server).
- From Bash: `pr-run file.jsx` or `pr-run -e 'code'` .

## Premiere ExtendScript notes
- Operate on `app.project.activeSequence` (same rule as AE's active comp); error if null.
- No undo-group API in Premiere ExtendScript; no built-in JSON (host.jsx serializes plain objects/arrays only).
- Time: `Time` objects have `.seconds`/`.ticks`; 254016000000 ticks per second; `seq.timebase` = ticks per frame.
- `app.enableQE()` exposes the undocumented `qe` DOM (e.g. adding video effects/transitions).
- `pr-run` default timeout is 60s; for long loops use `PR_TIMEOUT=600 pr-run ...`.

### Gotchas (learned the hard way)
- **Moving/reordering clips: use QE, not DOM.** `trackItem.move(Time)` reports the right positions, but Premiere's
  internal track order and `seq.end` go stale: renders come out wrong and the sequence can later show up empty.
  Use `qeItem.move("-00:00:10:00")` (relative timecode-string offset, negatives OK; format with
  `time.getFormatted(settings.videoFrameRate, settings.videoDisplayFormat)`). Find QE items with
  `qe.project.getActiveSequence().getVideoTrackAt(t).getItemAt(i)` (skip `type=="Empty"`). To reorder,
  stage everything +1h right, then move each clip into its slot. Afterwards verify that the QE item order is sorted and `seq.end` is correct.
- DOM `track.clips[i]` is **not** guaranteed to be in time order after edits; sort by `start.seconds`.
- Moving a linked V1 clip via DOM does not move its audio; move every item yourself (or delete audio if it doesn't matter).
- `videoTracks[1].overwriteClip(nestSequenceItem, t)` **also drops the nest's (silent) audio onto A2**, replacing
  the audio already there. Make nests video-only and check the audio tracks afterwards.
- `audioTracks[n].overwriteClip(sourceItem, t)` also replaces the V1 video (its effects are lost). Locking video
  tracks (`track.setLocked(1)`, numeric not boolean) sends the video to a new top track instead; delete that clip, then relink.
- Relink: select items (`setSelected(1,1)`), then `seq.unlinkSelection(); seq.linkSelection();` (link alone returns false).
- Lumetri **Input LUTs set via `setValue` (DOM or QE) never load**. You can't rebuild a LUT grade from script,
  so don't do anything that drops the Lumetri effect. Ask the user to Paste Attributes instead.
- `track.setMute(1)` / `setMute(0)` hides or shows a video track for test renders.

### Nesting a clip (works, keeps effects)
Target V1 only, untarget all audio, `seq.setInPoint/OutPoint(clip.start/end ticks)`, `seq.createSubsequence(false)`,
rename it, `projectItem.moveBin(bin)`, then `seq.videoTracks[1].overwriteClip(sub.projectItem, clip.start.seconds)`
(add the track first with QE `addTracks(1,1,0)`). Clear the in/out afterwards with `setInPoint(-400000)`.

### Frame exports / plates
- `qe.project.getActiveSequence().exportFrameTIFF(timecode, pathWithoutExt)` (also `exportFramePNG`/JPEG/DPX/Targa).
  These render at full sequence resolution with effects and run async (the file appears a few seconds later). Exports come from the QE *active* sequence.
- **Use TIFF for plates, not PNG.** PNG exports are tagged with a Rec.709 profile, so Photoshop and Preview shift the colours ("look off").
  TIFF has the same pixels and no profile.
- TIFF→PSD: `sips -s format psd in.tif --out out.psd`. This gives a flattened layer, tagged sRGB, with pixels unchanged. Photoshop also
  works (see Photoshop MCP).
- Quick look at many shots: export a mid-frame per clip, `sips -Z 960`, then tile into contact sheets with PIL.
