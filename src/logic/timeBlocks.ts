export const BLOCK_MIN = 45; // a todo has no length, so each one is drawn as this many minutes

export type Block = { id: string; start: number; col: number; cols: number }; // start = minutes since midnight

// Side-by-side columns for blocks that overlap in time. Blocks that touch no other get the full width.
export function layoutBlocks(items: { id: string; start: number }[]): Block[] {
  const sorted = [...items].sort((a, b) => a.start - b.start);
  const out: Block[] = [];
  let group: Block[] = [];
  let ends: number[] = []; // when each column frees up
  let groupEnd = -Infinity;
  const close = () => {
    for (const b of group) b.cols = ends.length;
    out.push(...group);
    group = [];
    ends = [];
  };
  for (const it of sorted) {
    if (it.start >= groupEnd) close(); // nothing in the group reaches this one: start a new group
    let col = ends.findIndex((e) => e <= it.start);
    if (col < 0) col = ends.length;
    ends[col] = it.start + BLOCK_MIN;
    groupEnd = Math.max(groupEnd, it.start + BLOCK_MIN);
    group.push({ id: it.id, start: it.start, col, cols: 1 });
  }
  close();
  return out;
}

// 'HH:mm' -> minutes since midnight.
export const minutesOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
