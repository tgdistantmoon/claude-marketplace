#!/bin/zsh
# Usage: quotes/extract_book.sh "books/<book>.pdf" [out.txt]
# Extracts the text of a PDF with macOS PDFKit (no extra installs) into books/text/<name>.txt.
# Each page starts with a line "=== PAGE n ===" so quotes can be traced back to the page.
set -e
IN="${1:?pdf path}"; IN="${IN:A}"
OUT="${2:-${IN:h}/text/${${IN:t:r}// /_}.txt}"
mkdir -p "${OUT:h}"
osascript -l JavaScript - "$IN" "$OUT" <<'EOF'
ObjC.import("Quartz"); ObjC.import("Foundation");
function run(argv) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(argv[0]));
  if (!doc || doc.isNil()) return "cannot open " + argv[0];
  let parts = [];
  for (let i = 0; i < doc.pageCount; i++) {
    const s = doc.pageAtIndex(i).string;
    parts.push("=== PAGE " + (i + 1) + " ===\n" + (s && !s.isNil() ? s.js : ""));
  }
  $(parts.join("\n")).writeToFileAtomicallyEncodingError(argv[1], true, $.NSUTF8StringEncoding, null);
  return doc.pageCount + " pages -> " + argv[1];
}
EOF
