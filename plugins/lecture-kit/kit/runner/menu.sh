#!/bin/zsh
# Usage: runner/menu.sh "Top Menu" ["Submenu" ...] "Item"
#   e.g. runner/menu.sh Edit Copy
#        runner/menu.sh Clip "Replace With Clip" "From Bin"
# Clicks a Premiere menu item, opening each level in turn (Premiere ignores
# direct clicks on nested items without opening the parent menus first).
# Needs Accessibility permission for the app running this (VS Code).
source "${0:A:h}/env.sh"; PROC="$PREMIERE_PROC"   # from setup (machine.json) or the newest installed Premiere
(( $# >= 2 )) || { echo "need a menu path"; exit 1; }

esc() { print -r -- "${1//\"/\\\"}"; }
top="$(esc "$1")"; shift
# Build the AppleScript reference for each level
ref="menu \"$top\" of menu bar 1"
script="set frontmost to true
delay 0.3
click menu bar item \"$top\" of menu bar 1
delay 0.25"
while (( $# > 1 )); do
  sub="$(esc "$1")"; shift
  script+="
click menu item \"$sub\" of $ref
delay 0.25"
  ref="menu 1 of menu item \"$sub\" of $ref"
done
last="$(esc "$1")"
script+="
if not (enabled of menu item \"$last\" of $ref) then
  key code 53
  error \"Menu item disabled: $last\"
end if
click menu item \"$last\" of $ref"

perl -e 'alarm 20; exec @ARGV' osascript -e "tell application \"System Events\" to tell process \"$PROC\"
$script
end tell" >/dev/null
