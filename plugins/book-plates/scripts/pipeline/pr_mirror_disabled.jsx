// Disable every book-track clip that starts with a disabled image-track clip (so the cut plays as before).
var r = []; for (var i = 0; i < BOOK.clips.numItems; i++) { var c = BOOK.clips[i];
  for (var j = 0; j < IMG.clips.numItems; j++) { var d = IMG.clips[j]; if (d.disabled && Math.abs(d.start.seconds - c.start.seconds) < 0.02 && !c.disabled) { c.disabled = true; r.push(c.name + "@" + c.start.seconds.toFixed(1)); } } }
"disabled: " + r.join(", ");
