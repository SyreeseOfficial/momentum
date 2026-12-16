export type Piece = { text: string; href?: string };

// URLs, then phone numbers (NANP-style 10 digits, or +country with 8+ digits). Dates like 2026-12-17 don't match.
const LINK = /(https?:\/\/[^\s]+|www\.[^\s]+)|((?<![\d+])(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)|(?<![\d+])\+\d[\d\s.-]{7,14}\d(?!\d))/g;

// Split text into plain and tappable pieces.
export function linkify(text: string): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    let hit = m[0];
    if (m[1]) hit = hit.replace(/[.,;:!?)\]'"]+$/, ''); // sentence punctuation is not part of the URL
    if (!hit) continue;
    const i = m.index!;
    if (i > last) out.push({ text: text.slice(last, i) });
    out.push({ text: hit, href: m[1] ? (hit.startsWith('www.') ? `https://${hit}` : hit) : `tel:${hit.replace(/[^\d+]/g, '')}` });
    last = i + hit.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
