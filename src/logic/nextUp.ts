import { Todo } from '../store/types';
import { today as todayOf } from './dates';

const pad = (n: number) => String(n).padStart(2, '0');

// The one open todo that is due soonest and not late yet: today or later, and if it has a time, not passed.
// A dated todo with no time counts as "end of that day". Ties go to the first in the list.
export function nextUp(todos: Todo[], now: Date): string | null {
  const day = todayOf(now);
  const clock = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  let best: { id: string; key: string } | null = null;
  for (const t of todos) {
    if (t.completed || !t.date || t.date < day || (t.date === day && t.time && t.time < clock)) continue;
    const key = `${t.date} ${t.time ?? '99:99'}`;
    if (!best || key < best.key) best = { id: t.id, key };
  }
  return best?.id ?? null;
}
