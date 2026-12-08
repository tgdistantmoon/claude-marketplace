# Sourced by every pipeline wrapper (zsh). Expects D = this folder. Sets ROOT (the book-plates plugin root), BIN (the adobe-bridges
# plugin's bin/, found via PATH or $BP_BRIDGES_BIN), and loads the project's book-plates.json into BP_* env vars (env already set wins).
ROOT=${D:h:h}
BIN=${BP_BRIDGES_BIN:-${$(command -v pr-run 2>/dev/null):h}}
[[ -x $BIN/pr-run && -x $BIN/ps-run ]] || { echo "ps-run/pr-run not found: install/enable the adobe-bridges plugin (or set BP_BRIDGES_BIN)" >&2; return 1 2>/dev/null || exit 1; }
if [[ -z $BP_VFX || -z $BP_PROJECT ]]; then
  _bpenv=$(python3 $ROOT/scripts/bpconf.py env) || { echo "$_bpenv" >&2; return 1 2>/dev/null || exit 1; }
  eval "$_bpenv"; unset _bpenv
fi
: ${BP_VFX:?BP_VFX not set: add vfxRoot to book-plates.json (run /book-plates:setup)}
