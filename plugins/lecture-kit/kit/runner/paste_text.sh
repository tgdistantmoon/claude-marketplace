#!/bin/zsh
# Usage: runner/paste_text.sh <x_points> <y_points> "<text>"
# Puts <text> on the clipboard, brings Premiere forward, double-clicks at screen point (x,y) (enters text editing
# in the Program Monitor), selects all text in that layer (⌘A), pastes (⌘V) and leaves editing (Esc).
# Needs Accessibility for VS Code. Coordinates are in screen POINTS (screenshot pixels / 2 on this Retina display).
source "${0:A:h}/env.sh"        # PREMIERE_PROC
X="$1"; Y="$2"; TEXT="$3"
print -rn -- "$TEXT" | LANG=en_US.UTF-8 pbcopy
osascript -e "tell application \"System Events\" to tell process \"$PREMIERE_PROC\" to set frontmost to true" >/dev/null
perl -e 'select(undef,undef,undef,0.4)'
osascript -l JavaScript -e "
ObjC.import('CoreGraphics');
var p = \$.CGPointMake($X, $Y);
\$.CGEventPost(0, \$.CGEventCreateMouseEvent(null, 5, p, 0));            // move there first
delay(0.15);
for (var n = 1; n <= 2; n++) {
  var d = \$.CGEventCreateMouseEvent(null, 1, p, 0); \$.CGEventSetIntegerValueField(d, 1, n); \$.CGEventPost(0, d);
  var u = \$.CGEventCreateMouseEvent(null, 2, p, 0); \$.CGEventSetIntegerValueField(u, 1, n); \$.CGEventPost(0, u);
  delay(0.05);
}
'clicked'" >/dev/null
perl -e 'select(undef,undef,undef,0.6)'
osascript -e 'tell application "System Events"
keystroke "a" using command down
delay 0.3
keystroke "v" using command down
delay 0.6
key code 53
end tell' >/dev/null
