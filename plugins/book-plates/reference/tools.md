# Scripts and tools

`$BPP` below = the book-plates plugin root. `ps-run` / `pr-run` come from the adobe-bridges plugin (on PATH).

## Runners (adobe-bridges plugin)
- `ps-run file.jsx | -e 'code'`: Photoshop (env `PS_UNDO`, `PS_TIMEOUT`, `PHOTOSHOP_APP`). `pr-run file.jsx | -e 'code'`: Premiere via the CEP panel (env `PR_TIMEOUT`).

## Config
- `python3 $BPP/scripts/bpconf.py show|check|env`: finds `book-plates.json` (env `BP_PROJECT`, else walks up from the cwd).
  Every pipeline `.sh` sources `pipeline/env.sh`, so `BP_VFX`, `BP_COURSE`, `BP_MASTERS`, `BP_BROLL`, `BP_STRINGOUT`, `PHOTOSHOP_APP` come
  from the config. Run the wrappers from the project folder (or export `BP_PROJECT`).

## scripts/
- `pipeline/br_*` (B-Roll master setup, see that section): `br.sh` + `br_common.jsx`, `br_dump.jsx`, `br_frames.jsx` (any frame list → JPEG/TIFF,
  never overwrites), `br_nests.jsx`, `br_organize.jsx`, `br_selects.jsx`, `br_plan.py` (classify frames, lightpan passes, naming/numbering, plan, PSDs).
- `pipeline/` (Super Duper / Super Composite toolkit; env `BP_S` = scratch dir, `BP_LESSON` = L0x, `BP_VFX` = VFX root, loaded from `book-plates.json` by `pipeline/env.sh`; any env var already set wins):
  `setup.sh` (writes `$BP_S/hdr.jsx`, which loads `plates.jsx` = `lib.jsx` + the `L4.*` helpers: open/inspect/dup/plate/setText/addPara/
  selfPatch/patchTex/corners/dropMask/finish with PSB fallback), `insp.sh`, `ins.sh`, `fin.sh`, `ship.sh`, `done.sh`;
  Python `focus.py` (cut frames → sharp band), `homo.py` (band → SO coords via `nonAffineTransform`, honours `motion.json`),
  `motion_from_dump.py`, `edges.py` (content bounds), `grid.py` (contact sheets, env `GW`/`GC`), `uids.py` (nest ObjectUIDs from a
  gunzipped .prproj), `chk.py` (PNG decode check), `crops.py` / `pts.py` / `sogrid.py` (focus by 100% crops, main↔SO mapping), `texalpha.jsx`
  (paper-texture coverage); Premiere `pr_bump_selects.jsx` (selects V1→V2, A5); `pr.sh` + `pr_common.jsx` with `pr_dump`, `pr_import_seqs`, `pr_place_slots`,
  `pr_mirror_disabled`, `pr_frames`, `pr_place_pngs`.
- `lib.jsx`: load with `$.evalFile(new File("$BPP/scripts/lib.jsx"))`, then use the `BP.*` helpers
  (`doc, bx, sq, paras, body, addPoint, caption, rectoNumber, setBox, makeProc, hiPct, place, preview`).
- `inspect.jsx`: set `$.global.__DOC` and `$.global.__OUT` (abs dir with trailing `/`), then `$.evalFile` it.
- `sheet.py`: `python3 $BPP/scripts/sheet.py out.jpg a.jpg b.jpg [--h 900]` tiles renders for review.
- Long multi-doc runs: `PS_TIMEOUT=400 ps-run ...`.
