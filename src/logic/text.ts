export const LONG_TODO = 100; // characters; a row shows one line, so past this the details belong in Notes

// "buy milk" -> "Buy milk". Only a plain lowercase first word is touched, so "iPhone case", "https://x.com" and "e.g. this" stay as typed.
export const capitalizeFirst = (text: string): string =>
  /^\p{Ll}[\p{Ll}'’]*(\s|$)/u.test(text) ? text[0].toUpperCase() + text.slice(1) : text;

// First non-empty line of a note, for the faded preview under a title.
export const notePreview = (notes?: string): string => notes?.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? '';
