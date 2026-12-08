#!/usr/bin/env python3
"""Find the project's book-plates.json and print it as shell exports (or check it).
   bpconf.py env     -> `export BP_...=...` lines (sourced by scripts/pipeline/env.sh)
   bpconf.py show    -> pretty-print the resolved config and where it came from
   bpconf.py check   -> verify paths exist; exit 1 if something required is missing
Lookup: $BP_PROJECT/book-plates.json, else walk up from the current directory."""
import json, os, shlex, sys

def find():
    start = os.environ.get("BP_PROJECT") or os.getcwd()
    d = os.path.abspath(start)
    while True:
        f = os.path.join(d, "book-plates.json")
        if os.path.isfile(f): return f
        if os.path.dirname(d) == d: return None
        d = os.path.dirname(d)

def load():
    f = find()
    if not f: sys.exit("No book-plates.json found (open the project folder and run /book-plates:setup, or set BP_PROJECT).")
    return f, json.load(open(f, encoding="utf-8"))

MAP = {  # config key -> env var
    "course": "BP_COURSE", "vfxRoot": "BP_VFX", "masterProjectsDir": "BP_MASTERS",
    "brollMasterProject": "BP_BROLL", "brollStringout": "BP_STRINGOUT", "photoshopApp": "PHOTOSHOP_APP",
}

def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "show"
    f, c = load()
    if cmd == "env":
        print("export BP_PROJECT=%s" % shlex.quote(os.path.dirname(f)))
        for k, v in MAP.items():
            if c.get(k) and not os.environ.get(v): print("export %s=%s" % (v, shlex.quote(str(c[k]))))
    elif cmd == "show":
        print("config:", f); print(json.dumps(c, indent=2, ensure_ascii=False))
    elif cmd == "check":
        bad = 0
        for k in ("course", "vfxRoot"):
            if not c.get(k): print("MISSING", k); bad = 1
        for k in ("vfxRoot", "masterProjectsDir"):
            p = c.get(k)
            if p: print(("ok      " if os.path.isdir(p) else "NOT FOUND ") + k + ": " + p); bad |= not os.path.isdir(p)
        for sub in ("BC_Psd/B-Roll", "BC_Plates/B-Roll", "BC_Exports"):
            p = os.path.join(c.get("vfxRoot", ""), sub)
            print(("ok      " if os.path.isdir(p) else "absent  ") + sub + ("" if os.path.isdir(p) else "  (created by the pipeline when needed)"))
        sys.exit(bad)
    else: sys.exit(__doc__)

main()
