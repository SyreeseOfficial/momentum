// "a\n\n  b " -> ["a", "b"]
export const splitPastedLines = (text: string): string[] =>
  text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
