// Leading list markers: "- ", "* ", bullets, "1. ", "2) ", "(3) ", then an optional "[ ]" / "[x]" box.
const MARKER = /^(?:[-*•‣◦▪●·–—]\s+|\d+[.)]\s+|\(\d+\)\s+)/;
const BOX = /^\[[ xX]?\]\s*/;
const BARE = /^(?:[-*•‣◦▪●·–—]|\d+[.)]|\(\d+\))$/; // a marker with nothing after it

export const stripMarker = (line: string): string => {
  const rest = line.replace(MARKER, '').replace(BOX, '').trim();
  return BARE.test(rest) ? '' : rest;
};

// "a\n\n  b " -> ["a", "b"]. With strip (default), "- a\n2. b" -> ["a", "b"] too.
export const splitPastedLines = (text: string, strip = true): string[] =>
  text.split(/\r?\n/).map((l) => (strip ? stripMarker(l.trim()) : l.trim())).filter(Boolean);
