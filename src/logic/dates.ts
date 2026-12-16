import { getCalendars } from 'expo-localization';
import { Todo, WeekStart } from '../store/types';

const pad = (n: number) => String(n).padStart(2, '0');
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// 'YYYY-MM-DD' in the phone's local time.
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = (now: Date = new Date()) => dateKey(now);
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
const hhmm = (now: Date) => `${pad(now.getHours())}:${pad(now.getMinutes())}`;

export type Bucket = 'important' | 'today' | 'tomorrow' | 'upcoming' | 'nodate' | 'completed';

export function bucketOf(t: Todo, todayKey: string): Bucket {
  if (t.completed) return 'completed';
  if (t.important) return 'important';
  if (!t.date) return 'nodate';
  if (t.date <= todayKey) return 'today'; // includes overdue
  if (t.date === addDays(todayKey, 1)) return 'tomorrow';
  return 'upcoming';
}

// Soonest date (undated last), then timed before untimed, then earlier time, then manual order.
// Important todos skip the time step: they sort by date then manual order, so hold-and-move works.
export function sortInBucket(list: Todo[], bucket: Bucket): Todo[] {
  const byOrder = (a: Todo, b: Todo) => b.order - a.order;
  const byDate = (a: Todo, b: Todo) =>
    a.date === b.date ? 0 : a.date === null ? 1 : b.date === null ? -1 : a.date < b.date ? -1 : 1;
  const byTime = (a: Todo, b: Todo) =>
    a.time === b.time ? 0 : a.time === null ? 1 : b.time === null ? -1 : a.time < b.time ? -1 : 1;
  const cmp =
    bucket === 'nodate'
      ? byOrder
      : bucket === 'important'
        ? (a: Todo, b: Todo) => byDate(a, b) || byOrder(a, b)
        : (a: Todo, b: Todo) => byDate(a, b) || byTime(a, b) || byOrder(a, b);
  return [...list].sort(cmp);
}

// Open todos of one category page, bucketed and sorted. Completed ones are handled by the caller.
export function groupForCategoryPage(todos: Todo[], categoryId: string, todayKey: string) {
  const out: Record<Exclude<Bucket, 'completed'>, Todo[]> = {
    important: [], today: [], tomorrow: [], upcoming: [], nodate: [],
  };
  for (const t of todos) {
    if (t.categoryId !== categoryId) continue;
    const b = bucketOf(t, todayKey);
    if (b !== 'completed') out[b].push(t);
  }
  for (const b of Object.keys(out) as (keyof typeof out)[]) out[b] = sortInBucket(out[b], b);
  return out;
}

// All page: inside each category, important first, then by date. Empty categories are hidden.
export function groupForAllPage(
  todos: Todo[],
  categories: { id: string; name: string; icon?: string | null }[],
  todayKey: string
) {
  return categories
    .map((c) => {
      const g = groupForCategoryPage(todos, c.id, todayKey);
      return { category: c, todos: [...g.important, ...g.today, ...g.tomorrow, ...g.upcoming, ...g.nodate] };
    })
    .filter((g) => g.todos.length);
}

// Which todos may be dragged, and who they may trade places with. null = not draggable.
export function dragGroup(t: Todo, bucket: Bucket): string | null {
  if (bucket === 'nodate') return 'nodate';
  if (bucket === 'important') return 'important:' + (t.date ?? '');
  return null;
}

export const isOverdue = (t: Todo, todayKey: string) => !t.completed && !!t.date && t.date < todayKey;
// Due today with a time that has already passed.
export const isTimePassed = (t: Todo, now: Date) =>
  !t.completed && t.date === today(now) && !!t.time && t.time < hhmm(now);

export function formatDateLabel(k: string, todayKey: string): string {
  if (k === todayKey) return 'Today';
  if (k === addDays(todayKey, 1)) return 'Tomorrow';
  const d = fromKey(k);
  if (k > todayKey && k <= addDays(todayKey, 6)) return DAYS[d.getDay()];
  const year = d.getFullYear() === fromKey(todayKey).getFullYear() ? '' : `, ${d.getFullYear()}`;
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}${year}`;
}

// 'HH:mm' -> "3:05 PM" or "15:05".
export function formatTimeLabel(time: string, is24h: boolean): string {
  const [h, m] = time.split(':').map(Number);
  if (is24h) return `${pad(h)}:${pad(m)}`;
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

// Whole days from a to b (negative if b is earlier). UTC math, so daylight saving can't shift it.
export const daysBetween = (a: string, b: string) => {
  const u = (k: string) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((u(b) - u(a)) / 86400000);
};
export const weekdayOf = (k: string) => fromKey(k).getDay(); // 0 = Sunday

// Next date after `k` that falls on weekday `dow` (1 to 7 days ahead, never today).
export const nextWeekday = (k: string, dow: number) => addDays(k, ((dow - weekdayOf(k) + 6) % 7) + 1);
// Weekend preset: the coming Saturday; on Saturday itself that is today, on Sunday the next Saturday.
export const weekendKey = (k: string) => addDays(k, (6 - weekdayOf(k) + 7) % 7);
// "Next week" preset: the first day of next week.
export const nextWeekKey = (k: string, weekStart: number) => nextWeekday(k, weekStart);

// Phone's week start (Android reports 1 = Sunday ... 7 = Saturday). Falls back to Monday.
export const systemWeekStart = () => {
  const fw = getCalendars()[0]?.firstWeekday;
  return fw ? fw - 1 : 1;
};
export const resolveWeekStart = (w: WeekStart) => (w === 'system' ? systemWeekStart() : w);

// What a todo row shows for its date: "3 days overdue", "in 2 days", else the plain label.
export function formatRelativeLabel(k: string, todayKey: string): string {
  const n = daysBetween(todayKey, k);
  if (n < 0) return `${-n} ${n === -1 ? 'day' : 'days'} overdue`;
  if (n >= 2 && n <= 6) return `in ${n} days`;
  return formatDateLabel(k, todayKey);
}

// Phone's 12/24h setting. Falls back to guessing from the locale if Android doesn't say.
export const phoneIs24h = () =>
  getCalendars()[0]?.uses24hourClock ??
  !/AM|PM/i.test(new Date(2020, 0, 1, 15, 0).toLocaleTimeString(undefined, { hour: 'numeric' }));
