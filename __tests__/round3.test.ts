import { capitalizeFirst, notePreview } from '../src/logic/text';
import { nextUp } from '../src/logic/nextUp';
import { layoutBlocks, minutesOf } from '../src/logic/timeBlocks';
import { makeTodo } from '../src/store/reducer';

test('capitalizeFirst only touches a plain lowercase first word', () => {
  expect(capitalizeFirst('buy milk')).toBe('Buy milk');
  expect(capitalizeFirst('call')).toBe('Call');
  expect(capitalizeFirst("don't forget")).toBe("Don't forget");
  expect(capitalizeFirst('éclair run')).toBe('Éclair run');
  expect(capitalizeFirst('iPhone case')).toBe('iPhone case');
  expect(capitalizeFirst('https://x.com read')).toBe('https://x.com read');
  expect(capitalizeFirst('e.g. this')).toBe('e.g. this');
  expect(capitalizeFirst('3 eggs')).toBe('3 eggs');
  expect(capitalizeFirst('Buy')).toBe('Buy');
  expect(capitalizeFirst('')).toBe('');
});

test('notePreview is the first non-empty line', () => {
  expect(notePreview('\n  \n hello \nworld')).toBe('hello');
  expect(notePreview(undefined)).toBe('');
  expect(notePreview('  ')).toBe('');
});

const T = (id: string, date: string | null, time: string | null = null, extra = {}) => ({ ...makeTodo(id, 1, id, 'inbox', { date, time }), ...extra });
const NOW = new Date(2026, 11, 16, 10, 0);

test('nextUp picks the soonest not-yet-late dated todo', () => {
  expect(nextUp([], NOW)).toBeNull();
  expect(nextUp([T('a', null)], NOW)).toBeNull();
  expect(nextUp([T('late', '2026-12-15'), T('b', '2026-12-18')], NOW)).toBe('b'); // overdue is not "up next"
  expect(nextUp([T('passed', '2026-12-16', '09:00'), T('c', '2026-12-17')], NOW)).toBe('c');
  expect(nextUp([T('c', '2026-12-17', '08:00'), T('t', '2026-12-16')], NOW)).toBe('t'); // untimed today = end of today, still before tomorrow
  expect(nextUp([T('x', '2026-12-16'), T('y', '2026-12-16', '15:00')], NOW)).toBe('y'); // a time beats "any time today"
  expect(nextUp([T('done', '2026-12-16', '11:00', { completed: true })], NOW)).toBeNull();
  expect(nextUp([T('first', '2026-12-17'), T('second', '2026-12-17')], NOW)).toBe('first');
});

test('layoutBlocks gives overlapping blocks their own columns', () => {
  const m = (h: number, min = 0) => h * 60 + min;
  expect(layoutBlocks([])).toEqual([]);
  expect(layoutBlocks([{ id: 'a', start: m(9) }, { id: 'b', start: m(11) }])).toEqual([
    { id: 'a', start: m(9), col: 0, cols: 1 },
    { id: 'b', start: m(11), col: 0, cols: 1 },
  ]);
  const two = layoutBlocks([{ id: 'a', start: m(9) }, { id: 'b', start: m(9, 30) }]);
  expect(two.map((b) => [b.id, b.col, b.cols])).toEqual([['a', 0, 2], ['b', 1, 2]]);
  // a third block after the first frees up reuses its column; a block just after the group (>= 45 min) starts fresh
  const chain = layoutBlocks([{ id: 'a', start: m(9) }, { id: 'b', start: m(9, 30) }, { id: 'c', start: m(9, 45) }, { id: 'd', start: m(10, 30) }]);
  expect(chain.map((b) => [b.id, b.col, b.cols])).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 0, 2], ['d', 0, 1]]);
  expect(layoutBlocks([{ id: 'a', start: 60 }, { id: 'b', start: 60 }]).map((b) => b.col)).toEqual([0, 1]);
});

test('minutesOf', () => {
  expect(minutesOf('00:00')).toBe(0);
  expect(minutesOf('13:05')).toBe(785);
});

import { duplicateTodo } from '../src/store/reducer';
import { parseData } from '../src/store/data';
import { emptyData } from '../src/store/types';

test('duplicateTodo is a fresh open copy with its own ids', () => {
  const orig = { ...T('a', '2026-12-17', '09:00', { completed: true, completedAt: 5, notes: 'n', touchedAt: 9, important: true, subtasks: [{ id: 's1', text: 'x', done: true }] }) };
  let n = 0;
  const c = duplicateTodo(orig, 100, 'b', () => `step${++n}`);
  expect(c).toMatchObject({ id: 'b', text: 'a', notes: 'n', date: '2026-12-17', time: '09:00', important: true, completed: false, completedAt: null, createdAt: 100 });
  expect(c.touchedAt).toBeUndefined();
  expect(c.subtasks).toEqual([{ id: 'step1', text: 'x', done: false }]);
  expect(orig.completed).toBe(true); // the original is untouched
});

test('new settings default off and old saves get them', () => {
  expect(emptyData().settings).toMatchObject({ autoCapitalize: false, notesPreview: false });
  const old = JSON.stringify({ version: 1, todos: [], categories: [], settings: { theme: 'dark' } });
  expect(parseData(old)!.settings).toMatchObject({ theme: 'dark', autoCapitalize: false, notesPreview: false });
});
