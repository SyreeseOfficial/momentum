import { splitPastedLines } from '../src/logic/splitPastedLines';
import { parseData } from '../src/store/data';
import { makeTodo, reducer } from '../src/store/reducer';
import { emptyData } from '../src/store/types';

const t = (id: string, text = id) => makeTodo(text, 1, id);

test('splitPastedLines trims and drops empty lines', () => {
  expect(splitPastedLines('a\n\n  b  \r\n   \nc')).toEqual(['a', 'b', 'c']);
  expect(splitPastedLines('  \n ')).toEqual([]);
});

test('add keeps paste order, newest batch on top', () => {
  let s = reducer(emptyData(), { type: 'add', todos: [t('a')] });
  s = reducer(s, { type: 'add', todos: [t('b'), t('c')] });
  const byOrder = [...s.todos].sort((x, y) => y.order - x.order).map((x) => x.id);
  expect(byOrder).toEqual(['b', 'c', 'a']);
});

test('toggle completes and restores', () => {
  let s = reducer(emptyData(), { type: 'add', todos: [t('a')] });
  s = reducer(s, { type: 'toggle', id: 'a', now: 99 });
  expect(s.todos[0]).toMatchObject({ completed: true, completedAt: 99 });
  s = reducer(s, { type: 'toggle', id: 'a', now: 100 });
  expect(s.todos[0]).toMatchObject({ completed: false, completedAt: null });
});

test('delete then restore brings the todo back once', () => {
  let s = reducer(emptyData(), { type: 'add', todos: [t('a'), t('b')] });
  s = reducer(s, { type: 'delete', ids: ['a'], now: 5 });
  expect(s.todos.map((x) => x.id)).toEqual(['b']);
  expect(s.trash.map((x) => x.todo.id)).toEqual(['a']);
  s = reducer(s, { type: 'restore', ids: ['a'] });
  s = reducer(s, { type: 'restore', ids: ['a'] });
  expect(s.trash).toEqual([]);
  expect(s.todos.map((x) => x.id).sort()).toEqual(['a', 'b']);
});

test('parseData rejects junk and fills missing settings', () => {
  expect(parseData(null)).toBeNull();
  expect(parseData('{oops')).toBeNull();
  expect(parseData('{"version":2,"todos":[],"categories":[]}')).toBeNull();
  const d = parseData('{"version":1,"todos":[],"categories":[]}');
  expect(d?.settings.theme).toBe('system');
});

import { validateCategoryName } from '../src/logic/validateCategoryName';

test('validateCategoryName rules', () => {
  const cats = [{ id: 'w', name: 'Work', icon: null }];
  expect(validateCategoryName('Home', cats)).toBeNull();
  expect(validateCategoryName('  ', cats)).toBeTruthy();
  expect(validateCategoryName('a'.repeat(20), cats)).toBeNull();
  expect(validateCategoryName('a'.repeat(21), cats)).toBeTruthy();
  expect(validateCategoryName('ALL', cats)).toBeTruthy();
  expect(validateCategoryName('inbox', cats)).toBeTruthy();
  expect(validateCategoryName('work', cats)).toBeTruthy();
  expect(validateCategoryName('work', cats, 'w')).toBeNull(); // renaming itself
});

test('category reducer: add, edit, reorder, move, remove', () => {
  let s = reducer(emptyData(), { type: 'add', todos: [t('a'), t('b')] });
  s = reducer(s, { type: 'addCategory', category: { id: 'w', name: 'Work', icon: null } });
  s = reducer(s, { type: 'addCategory', category: { id: 'h', name: 'Home', icon: null } });
  s = reducer(s, { type: 'editCategory', id: 'w', name: 'Job', icon: 'briefcase' });
  expect(s.categories[0]).toEqual({ id: 'w', name: 'Job', icon: 'briefcase' });
  s = reducer(s, { type: 'reorderCategories', ids: ['h', 'w'] });
  expect(s.categories.map((c) => c.id)).toEqual(['h', 'w']);
  s = reducer(s, { type: 'moveTodos', ids: ['a', 'b'], categoryId: 'w' });
  expect(s.todos.every((x) => x.categoryId === 'w')).toBe(true);
  s = reducer(s, { type: 'removeCategory', id: 'w' });
  expect(s.categories.map((c) => c.id)).toEqual(['h']);
  expect(s.todos.every((x) => x.categoryId === 'inbox')).toBe(true);
});

import { openCount } from '../src/logic/openCount';
describe('openCount', () => {
  const mk = (categoryId: string, completed: boolean) => ({ categoryId, completed }) as any;
  const todos = [mk('inbox', false), mk('inbox', true), mk('w', false)];
  it('counts open todos per tab and all', () => {
    expect(openCount(todos, 'inbox')).toBe(1);
    expect(openCount(todos, 'w')).toBe(1);
    expect(openCount(todos, 'all')).toBe(2);
  });
});

test('makeTodo uses the given category, Inbox by default', () => {
  const { makeTodo } = require('../src/store/reducer');
  expect(makeTodo('a', 1, 'x').categoryId).toBe('inbox');
  expect(makeTodo('a', 1, 'x', 'work').categoryId).toBe('work');
});

test('select mode: patchMany, completeMany', () => {
  const dated = makeTodo('a', 1, 'a', 'inbox', { date: '2026-01-05', time: '09:00' });
  let s = reducer(emptyData(), { type: 'add', todos: [dated, t('b'), t('c')] });
  s = reducer(s, { type: 'patchMany', ids: ['a', 'b'], patch: { important: true } });
  expect(s.todos.filter((x) => x.important).map((x) => x.id).sort()).toEqual(['a', 'b']);
  s = reducer(s, { type: 'patchMany', ids: ['a'], patch: { date: null } }); // clearing date clears time
  expect(s.todos.find((x) => x.id === 'a')).toMatchObject({ date: null, time: null });
  s = reducer(s, { type: 'toggle', id: 'b', now: 5 });
  s = reducer(s, { type: 'completeMany', ids: ['a', 'b'], now: 9 }); // b already done: keeps its time
  expect(s.todos.find((x) => x.id === 'a')).toMatchObject({ completed: true, completedAt: 9 });
  expect(s.todos.find((x) => x.id === 'b')?.completedAt).toBe(5);
  expect(s.todos.find((x) => x.id === 'c')?.completed).toBe(false);
});
