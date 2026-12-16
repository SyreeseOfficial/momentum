import { addDays, dateKey, weekdayOf } from './dates';

// The log counts todos completed per day ('YYYY-MM-DD'), so stats outlive deleted todos.
type Log = Record<string, number>;

export function bump(log: Log, ms: number, by: number): Log {
  const k = dateKey(new Date(ms));
  const { [k]: old = 0, ...rest } = log;
  return old + by > 0 ? { ...rest, [k]: old + by } : rest;
}

// Old saves have no log: rebuild it from the completed todos still around.
export const logFromTodos = (todos: { completedAt: number | null }[]): Log =>
  todos.reduce<Log>((l, t) => (t.completedAt === null ? l : bump(l, t.completedAt, 1)), {});

// Days in a row with at least one completion. Today may still be empty without breaking it.
export function streak(log: Log, todayKey: string): number {
  let k = log[todayKey] ? todayKey : addDays(todayKey, -1);
  let n = 0;
  while (log[k]) {
    n++;
    k = addDays(k, -1);
  }
  return n;
}

export const weekStartKey = (k: string, weekStart: number) => addDays(k, -((weekdayOf(k) - weekStart + 7) % 7));

export const countBetween = (log: Log, from: string, days: number) =>
  Array.from({ length: days }, (_, i) => log[addDays(from, i)] ?? 0).reduce((a, b) => a + b, 0);

// Completions per week, oldest first, ending with the current week.
export function weeklyCounts(log: Log, todayKey: string, weekStart: number, weeks: number) {
  const thisWeek = weekStartKey(todayKey, weekStart);
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(thisWeek, -7 * (weeks - 1 - i));
    return { start, n: countBetween(log, start, 7) };
  });
}
