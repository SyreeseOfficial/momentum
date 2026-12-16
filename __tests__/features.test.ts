import { linkify } from '../src/logic/linkify';
import { toMarkdown } from '../src/logic/markdown';
import { planReminders } from '../src/logic/reminders';
import { splitPastedLines } from '../src/logic/splitPastedLines';
import { streak, weeklyCounts } from '../src/logic/stats';
import { parseData, sampleData } from '../src/store/data';
import { makeTodo, reducer, TRASH_DAYS } from '../src/store/reducer';
import { AppData, emptyData } from '../src/store/types';

const DAY = 86400000;
const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();
const add = (d: AppData, ...ids: string[]) => reducer(d, { type: 'add', todos: ids.map((id) => makeTodo(id, 1, id)) });

test('pasted lists lose bullets, numbers and checkboxes but keep real text', () => {
  const pasted = '- milk\n* eggs\n• bread\n1. call mom\n2) pay rent\n(3) walk dog\n- [ ] task\n- [x] done task\n-\n4.\n-5 degrees\n1.5 liters\n3 apples';
  expect(splitPastedLines(pasted)).toEqual(['milk', 'eggs', 'bread', 'call mom', 'pay rent', 'walk dog', 'task', 'done task', '-5 degrees', '1.5 liters', '3 apples']);
  expect(splitPastedLines('1. keep me', false)).toEqual(['1. keep me']);
});

test('completing and unticking keeps the daily log honest', () => {
  let d = add(emptyData(), 'a', 'b');
  const t1 = noon(2026, 12, 14);
  d = reducer(d, { type: 'toggle', id: 'a', now: t1 });
  d = reducer(d, { type: 'completeMany', ids: ['a', 'b'], now: t1 }); // a is already done: only b counts
  expect(d.log).toEqual({ '2026-12-14': 2 });
  d = reducer(d, { type: 'toggle', id: 'a', now: t1 + DAY }); // untick takes it back from the day it was ticked
  expect(d.log).toEqual({ '2026-12-14': 1 });
  d = reducer(d, { type: 'delete', ids: ['b'], now: t1 }); // deleting does not rewrite history
  expect(d.log).toEqual({ '2026-12-14': 1 });
});

test('streak ignores an empty today, resets after a gap, and weeks add up', () => {
  const log = { '2026-12-12': 1, '2026-12-13': 2, '2026-12-14': 1 };
  expect(streak(log, '2026-12-14')).toBe(3);
  expect(streak(log, '2026-12-15')).toBe(3); // today not done yet: still counts
  expect(streak(log, '2026-12-16')).toBe(0); // a missed day just ends it
  expect(streak({}, '2026-12-16')).toBe(0);
  const weeks = weeklyCounts(log, '2026-12-14', 1, 3); // weeks start Monday; 2026-12-14 is a Monday
  expect(weeks.map((w) => w.n)).toEqual([0, 3, 1]);
});

test('trash: delete, restore, purge after 30 days; autoDelete setting never touches it', () => {
  let d = add(emptyData(), 'a', 'b');
  d = reducer(d, { type: 'delete', ids: ['a', 'b'], now: 1000 });
  d = reducer(d, { type: 'autoDelete', now: 1000 + (TRASH_DAYS - 1) * DAY });
  expect(d.trash).toHaveLength(2);
  d = reducer(d, { type: 'autoDelete', now: 1000 + TRASH_DAYS * DAY });
  expect(d.trash).toHaveLength(0);
  d = reducer(d, { type: 'restore', ids: ['a'] }); // gone for good
  expect(d.todos).toHaveLength(0);
});

test('restoring from trash into a removed category lands in Inbox; purge removes only the named ones', () => {
  let d = emptyData();
  d = reducer(d, { type: 'addCategory', category: { id: 'k', name: 'K', icon: null } });
  d = reducer(d, { type: 'add', todos: [makeTodo('a', 1, 'a', 'k'), makeTodo('b', 1, 'b')] });
  d = reducer(d, { type: 'delete', ids: ['a', 'b'], now: 1 });
  d = reducer(d, { type: 'removeCategory', id: 'k' });
  d = reducer(d, { type: 'purge', ids: ['b'] });
  d = reducer(d, { type: 'restore', ids: ['a', 'b'] });
  expect(d.todos.map((t) => [t.id, t.categoryId])).toEqual([['a', 'inbox']]);
});

test('category undo puts it back in place with its todos', () => {
  let d = emptyData();
  const cats = ['x', 'y', 'z'].map((id) => ({ id, name: id, icon: null }));
  cats.forEach((category) => (d = reducer(d, { type: 'addCategory', category })));
  d = reducer(d, { type: 'add', todos: [makeTodo('a', 1, 'a', 'y'), makeTodo('b', 1, 'b', 'y')] });
  d = reducer(d, { type: 'removeCategory', id: 'y' });
  expect(d.todos.every((t) => t.categoryId === 'inbox')).toBe(true);
  d = reducer(d, { type: 'restoreCategory', category: cats[1], index: 1, todoIds: ['a', 'b'] });
  expect(d.categories.map((c) => c.id)).toEqual(['x', 'y', 'z']);
  expect(d.todos.every((t) => t.categoryId === 'y')).toBe(true);
  expect(reducer(d, { type: 'restoreCategory', category: cats[1], index: 1, todoIds: [] })).toBe(d); // twice does nothing
});

test('subtasks toggle and touchedAt updates only when given a time', () => {
  let d = add(emptyData(), 'a');
  d = reducer(d, { type: 'update', id: 'a', patch: { subtasks: [{ id: 's', text: 'x', done: false }] } });
  expect(d.todos[0].touchedAt).toBeUndefined();
  d = reducer(d, { type: 'toggleSubtask', id: 'a', subId: 's', now: 7 });
  expect(d.todos[0].subtasks![0].done).toBe(true);
  expect(d.todos[0].touchedAt).toBe(7);
});

test('old saves get a log, an empty trash and the new setting defaults', () => {
  const raw = JSON.stringify({
    version: 1,
    categories: [],
    todos: [{ id: 'a', text: 'a', categoryId: 'inbox', completed: true, completedAt: noon(2026, 12, 14) }],
    settings: { theme: 'dark' },
  });
  const d = parseData(raw)!;
  expect(d.log).toEqual({ '2026-12-14': 1 });
  expect(d.trash).toEqual([]);
  expect(d.settings).toMatchObject({ theme: 'dark', haptics: true, amoled: false, nudgeOn: false, nudgeTime: '09:00' });
  expect(parseData(JSON.stringify({ version: 1, todos: [], categories: [], trash: [1, { todo: { id: 'x', text: 'x' }, deletedAt: 1 }] }))!.trash).toHaveLength(1);
});

test('first run gets one sample todo with steps', () => {
  const d = sampleData(5);
  expect(d.todos).toHaveLength(1);
  expect(d.todos[0].subtasks!.length).toBeGreaterThan(2);
});

test('reminders: timed todos in the future, one nudge a day only while something is overdue', () => {
  const now = new Date(2026, 11, 16, 10, 0); // Wed 16 Dec 2026, 10:00
  const todo = (id: string, extra: object) => ({ ...makeTodo(id, 1, id), ...extra });
  const todos = [
    todo('future', { date: '2026-12-16', time: '15:00' }),
    todo('past', { date: '2026-12-16', time: '08:00' }),
    todo('done', { date: '2026-12-17', time: '09:00', completed: true }),
    todo('noTime', { date: '2026-12-17' }),
    todo('late', { date: '2026-12-15' }),
  ];
  const plan = planReminders(todos, { nudgeOn: true, nudgeTime: '09:00' }, now, true);
  expect(plan.filter((p) => p.channel === 'reminders').map((p) => p.id)).toEqual(['todo-future']);
  // 09:00 today already passed. On the 17th three open todos are dated before it; on the 18th 'noTime' joins them.
  const nudges = plan.filter((p) => p.channel === 'nudge');
  expect(nudges.map((p) => p.id)).toEqual(['nudge-2026-12-17', 'nudge-2026-12-18', 'nudge-2026-12-19', 'nudge-2026-12-20', 'nudge-2026-12-21', 'nudge-2026-12-22']);
  expect(nudges[0].body).toContain('3 todos are overdue');
  expect(nudges[1].body).toContain('4 todos are overdue');
  expect(planReminders(todos, { nudgeOn: false, nudgeTime: '09:00' }, now, true).some((p) => p.channel === 'nudge')).toBe(false);
  expect(planReminders([todo('x', { date: '2026-12-30' })], { nudgeOn: true, nudgeTime: '09:00' }, now, true).filter((p) => p.channel === 'nudge').length).toBe(0);
});

test('linkify finds urls and phone numbers, not dates or prices', () => {
  expect(linkify('call (555) 123-4567 or see https://a.com/x, ok')).toEqual([
    { text: 'call ' },
    { text: '(555) 123-4567', href: 'tel:5551234567' },
    { text: ' or see ' },
    { text: 'https://a.com/x', href: 'https://a.com/x' },
    { text: ', ok' },
  ]);
  expect(linkify('www.site.org.')).toEqual([{ text: 'www.site.org', href: 'https://www.site.org' }, { text: '.' }]);
  expect(linkify('+44 20 7946 0958')[0].href).toBe('tel:+442079460958');
  for (const plain of ['due 2026-12-17', 'pay $1,250.00', 'buy 3 apples', 'room 1234']) expect(linkify(plain)).toEqual([{ text: plain }]);
});

test('markdown export is an Obsidian checklist', () => {
  let d = emptyData();
  d = reducer(d, { type: 'addCategory', category: { id: 'w', name: 'Work', icon: null } });
  d = reducer(d, {
    type: 'add',
    todos: [
      { ...makeTodo('Ship it', 1, 'a', 'w', { date: '2026-12-17', time: '15:00', important: true }), notes: 'line one\nline two', subtasks: [{ id: 's', text: 'step', done: true }] },
      { ...makeTodo('Old', 1, 'b'), completed: true },
    ],
  });
  expect(toMarkdown(d, true)).toBe(
    '# Momentum\n\n## Inbox\n\n- [x] Old\n\n## Work\n\n- [ ] Ship it (2026-12-17 15:00) #important\n    - [x] step\n    > line one\n    > line two\n',
  );
});
