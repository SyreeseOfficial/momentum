import { addDays, dateKey } from './dates';
import { Todo } from '../store/types';

// Six rows of seven 'YYYY-MM-DD' keys, starting on `weekStart` (0 = Sunday). Edge days belong to the
// neighbouring months. Always six rows so the screen below the grid doesn't jump between months.
export function monthGrid(year: number, month: number, weekStart: number): string[][] {
  const lead = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;
  const start = dateKey(new Date(year, month, 1 - lead));
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
}

// Per day: does it have open todos, and are any of them overdue.
export function dayMarks(todos: Todo[], todayKey: string): Map<string, { overdue: boolean }> {
  const out = new Map<string, { overdue: boolean }>();
  for (const t of todos) {
    if (t.completed || !t.date) continue;
    out.set(t.date, { overdue: t.date < todayKey || !!out.get(t.date)?.overdue });
  }
  return out;
}
