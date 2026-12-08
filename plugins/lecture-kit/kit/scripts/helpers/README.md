# scripts/helpers — small single-purpose tools

Run them like any other script: `runner/run_in_premiere.sh scripts/helpers/<name>.jsx <timeout s> '<ARGS json>'`.
They read or nudge one thing and edit no keyframes. Frames are timeline frames (ticks ÷ timebase).

| Script | ARGS | What it does |
|---|---|---|
| `v4all.jsx` | `{seq}` | Lists every V4 clip: start, end, name (tab-separated). |
| `v1all.jsx` | `{seq}` | Same for V1 (camera cuts). |
| `v4range.jsx` | `{a, b}` | Lists clips on every video track between frames a and b (active sequence). |
| `v4names.jsx` | `{}` | Lists every V4 still with its timecode, used to check for repeats. |
| `getpos.jsx` | `{a, b}` | Position, scale and file path of the V4 stills between a and b. |
| `rm_v4.jsx` | `{seq, start, track?}` | Removes the timeline clip at `start` (images only on V4). The project item stays. |
| `extend56.jsx` | `{seq, start, end, tracks}` | Sets the end of the clip starting at `start` on each track. |
| `extstart.jsx` | `{seq, start, newStart, tracks}` | Moves a clip's start edge (trim) and keeps its end. |
| `nestops.jsx` | `{seq, back, ops}` | Inside a nest: `in` (slip), `move`, `razor`, `en` (enable). Clip moves only. |
| `shiftclip.jsx` | `{nest, layer, start, dy}` | Moves a text piece's Position Y by dy px. |
| `pieces.jsx` | `{a, b}` | Lists the overlay pieces on V9–V13 between a and b. |
| `cardscan.jsx` | `{nest}` | Lists a text nest's card layers and their timing. |
| `aclips.jsx` | `{}` | Lists audio clips on A2 and up, with media paths. |
| `akeys.jsx` | `{track, a, b}` | Audio clips in a range, with Volume Level keys and track mute states. |
| `audtracks.jsx` | `{}` | Clip count and first/last clip per track. |
| `even.py`, `taper.py` | (python) | Line-break search for card text: even lines, or a tapered block under the width cap. |
| `fxprobe.jsx` | `{track, max}`: lists effects on a track's clips, with counts (read-only). |
| `fxparams.jsx` | `{track, match}`: lists one effect's parameters on the track's first clip (read-only). |
