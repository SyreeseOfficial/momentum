import {
  addDays, bucketOf, dragGroup, formatDateLabel, formatTimeLabel, groupForAllPage,
  groupForCategoryPage, isOverdue, isTimePassed, sortInBucket, today,
} from '../src/logic/dates';
import { reorder } from '../src/logic/reorder';
import { makeTodo, reducer } from '../src/store/reducer';
import { emptyData, Todo } from '../src/store/types';

const T = '2026-12-16'; // a Wednesday
const mk = (id: string, o: Partial<Todo> = {}): Todo => ({ ...makeTodo(id, 1, id), ...o });

test('addDays crosses month and year', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays(T, -1)).toBe('2026-12-15');
});

test('buckets', () => {
  expect(bucketOf(mk('a', { date: addDays(T, -1) }), T)).toBe('today'); // overdue
  expect(bucketOf(mk('a', { date: T }), T)).toBe('today');
  expect(bucketOf(mk('a', { date: addDays(T, 1) }), T)).toBe('tomorrow');
  expect(bucketOf(mk('a', { date: addDays(T, 2) }), T)).toBe('upcoming');
  expect(bucketOf(mk('a'), T)).toBe('nodate');
  expect(bucketOf(mk('a', { important: true, date: T }), T)).toBe('important');
  expect(bucketOf(mk('a', { important: true }), T)).toBe('important');
  expect(bucketOf(mk('a', { important: true, completed: true }), T)).toBe('completed');
});

test('midnight moves tomorrow into today', () => {
  const t = mk('a', { date: '2026-12-17' });
  expect(bucketOf(t, today(new Date(2026, 11, 16, 23, 59)))).toBe('tomorrow');
  expect(bucketOf(t, today(new Date(2026, 11, 17, 0, 0)))).toBe('today');
});

test('sort: date, timed before untimed, then time', () => {
  const l = [
    mk('untimed', { date: T }),
    mk('late', { date: T, time: '15:00' }),
    mk('early', { date: T, time: '09:00' }),
    mk('yday', { date: addDays(T, -1) }),
  ];
  expect(sortInBucket(l, 'today').map((x) => x.id)).toEqual(['yday', 'early', 'late', 'untimed']);
});

test('important: by date, undated last; nodate: newest (highest order) first', () => {
  const imp = [mk('u', { important: true }), mk('later', { important: true, date: '2026-12-20' }), mk('soon', { important: true, date: T })];
  expect(sortInBucket(imp, 'important').map((x) => x.id)).toEqual(['soon', 'later', 'u']);
  const nd = [mk('old', { order: 1 }), mk('new', { order: 5 })];
  expect(sortInBucket(nd, 'nodate').map((x) => x.id)).toEqual(['new', 'old']);
});

test('category page lists each todo once', () => {
  const g = groupForCategoryPage(
    [mk('i', { important: true, date: T }), mk('t', { date: T }), mk('n'), mk('other', { categoryId: 'x' })],
    'inbox', T
  );
  expect(g.important.map((x) => x.id)).toEqual(['i']);
  expect(g.today.map((x) => x.id)).toEqual(['t']);
  expect(g.nodate.map((x) => x.id)).toEqual(['n']);
});

test('all page: per category, important first then date; empty categories hidden', () => {
  const g = groupForAllPage(
    [mk('n'), mk('d', { date: T }), mk('i', { important: true }), mk('w', { categoryId: 'work' })],
    [{ id: 'inbox', name: 'Inbox' }, { id: 'work', name: 'Work' }, { id: 'empty', name: 'Empty' }], T
  );
  expect(g.map((x) => x.category.id)).toEqual(['inbox', 'work']);
  expect(g[0].todos.map((x) => x.id)).toEqual(['i', 'd', 'n']);
});

test('overdue and time passed', () => {
  expect(isOverdue(mk('a', { date: addDays(T, -1) }), T)).toBe(true);
  expect(isOverdue(mk('a', { date: T }), T)).toBe(false);
  expect(isOverdue(mk('a', { date: addDays(T, -1), completed: true }), T)).toBe(false);
  const now = new Date(2026, 11, 16, 14, 30);
  expect(isTimePassed(mk('a', { date: T, time: '14:00' }), now)).toBe(true);
  expect(isTimePassed(mk('a', { date: T, time: '15:00' }), now)).toBe(false);
  expect(isTimePassed(mk('a', { date: addDays(T, 1), time: '01:00' }), now)).toBe(false);
  expect(isTimePassed(mk('a', { date: addDays(T, -1), time: '01:00' }), now)).toBe(false); // overdue date is red already
});

test('labels', () => {
  expect(formatDateLabel(T, T)).toBe('Today');
  expect(formatDateLabel('2026-12-17', T)).toBe('Tomorrow');
  expect(formatDateLabel('2026-12-19', T)).toBe('Sat');
  expect(formatDateLabel('2026-12-14', T)).toBe('Mon, Dec 14');
  expect(formatDateLabel('2027-01-05', T)).toBe('Tue, Jan 5, 2027');
  expect(formatTimeLabel('15:05', false)).toBe('3:05 PM');
  expect(formatTimeLabel('00:00', false)).toBe('12:00 AM');
  expect(formatTimeLabel('15:05', true)).toBe('15:05');
});

test('only undated and same-date important todos can drag', () => {
  expect(dragGroup(mk('a'), 'nodate')).toBe('nodate');
  expect(dragGroup(mk('a', { date: T }), 'today')).toBeNull();
  expect(dragGroup(mk('a', { important: true, date: T }), 'important')).toBe('important:' + T);
  expect(dragGroup(mk('a', { important: true, date: T }), 'important')).not.toBe(
    dragGroup(mk('b', { important: true, date: '2026-12-20' }), 'important')
  );
});

test('reorder only reshuffles the group', () => {
  const l = [mk('a', { order: 3 }), mk('b', { order: 2 }), mk('c', { order: 1 }), mk('z', { order: 9 })];
  const r = reorder(l, ['c', 'a', 'b']);
  expect(sortInBucket(r.filter((x) => x.id !== 'z'), 'nodate').map((x) => x.id)).toEqual(['c', 'a', 'b']);
  expect(r.find((x) => x.id === 'z')!.order).toBe(9);
});

test('update patches fields, keeps time only with a date', () => {
  let s = reducer(emptyData(), { type: 'add', todos: [mk('a', { date: T, time: '09:00' })] });
  s = reducer(s, { type: 'update', id: 'a', patch: { text: 'x', important: true } });
  expect(s.todos[0]).toMatchObject({ text: 'x', important: true, time: '09:00' });
  s = reducer(s, { type: 'update', id: 'a', patch: { date: null } });
  expect(s.todos[0]).toMatchObject({ date: null, time: null });
});

import { daysBetween, formatRelativeLabel, nextWeekKey, nextWeekday, resolveWeekStart, weekendKey } from '../src/logic/dates';
import { dayMarks, monthGrid } from '../src/logic/calendar';
import { parseData } from '../src/store/data';

test('relative labels', () => {
  expect(formatRelativeLabel('2026-12-13', T)).toBe('3 days overdue');
  expect(formatRelativeLabel('2026-12-15', T)).toBe('1 day overdue');
  expect(formatRelativeLabel(T, T)).toBe('Today');
  expect(formatRelativeLabel('2026-12-17', T)).toBe('Tomorrow');
  expect(formatRelativeLabel('2026-12-18', T)).toBe('in 2 days');
  expect(formatRelativeLabel('2026-12-22', T)).toBe('in 6 days');
  expect(formatRelativeLabel('2026-12-23', T)).toBe('Wed, Dec 23'); // a week out: the date reads better
});

test('daysBetween ignores daylight saving', () => {
  expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
  expect(daysBetween('2026-11-01', '2026-10-30')).toBe(-2);
});

test('weekend and next week presets', () => {
  expect(weekendKey(T)).toBe('2026-12-19'); // Wed -> Sat
  expect(weekendKey('2026-12-19')).toBe('2026-12-19'); // Sat is the weekend
  expect(weekendKey('2026-12-20')).toBe('2026-12-26'); // Sun -> next Sat
  expect(nextWeekKey(T, 1)).toBe('2026-12-21'); // Mon-start
  expect(nextWeekKey(T, 0)).toBe('2026-12-20'); // Sun-start
  expect(nextWeekKey('2026-12-21', 1)).toBe('2026-12-28'); // on Monday: a full week out, not today
  expect(nextWeekday(T, 3)).toBe('2026-12-23');
  expect(resolveWeekStart(6)).toBe(6);
});

test('month grid: six weeks, honors week start, pads with neighbours', () => {
  const sun = monthGrid(2026, 11, 0); // Dec 2026 starts on a Tuesday
  expect(sun).toHaveLength(6);
  expect(sun.every((w) => w.length === 7)).toBe(true);
  expect(sun[0][0]).toBe('2026-11-29');
  expect(sun[0][2]).toBe('2026-12-01');
  const mon = monthGrid(2026, 11, 1);
  expect(mon[0][0]).toBe('2026-11-30');
  expect(mon[0][1]).toBe('2026-12-01');
  expect(monthGrid(2026, 2, 1)[0][0]).toBe('2026-02-23'); // Mar 1 2026 is a Sunday: six days of padding
  expect(monthGrid(2027, 0, 1)[0][0]).toBe('2026-12-28'); // across the year
});

test('day marks: open todos only, red when overdue', () => {
  const m = dayMarks([mk('a', { date: '2026-12-10' }), mk('b', { date: T }), mk('c', { date: '2026-12-20', completed: true }), mk('d')], T);
  expect([...m.keys()].sort()).toEqual(['2026-12-10', T]);
  expect(m.get('2026-12-10')!.overdue).toBe(true);
  expect(m.get(T)!.overdue).toBe(false);
});

test('older saves load with the new settings filled in', () => {
  const old = JSON.stringify({ version: 1, todos: [{ id: 'a', text: 'x', categoryId: 'inbox' }], categories: [], settings: { theme: 'dark', timePresets: { morning: '08:00' } } });
  const d = parseData(old)!;
  expect(d.settings.theme).toBe('dark');
  expect(d.settings.timePresets).toEqual({ morning: '08:00', afternoon: '14:00', evening: '19:00' });
  expect(d.settings.collapsed).toEqual(['done']);
  expect(d.settings.weekStart).toBe('system');
  expect(d.todos[0].notes).toBeUndefined(); // notes are optional
});
