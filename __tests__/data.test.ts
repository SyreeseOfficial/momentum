import { parseData } from '../src/store/data';

const t = (id: string, categoryId = 'inbox') => ({ id, text: id, categoryId });

test('garbage and wrong versions give null', () => {
  for (const raw of [null, '', '{oops', 'null', '[]', '{"version":2,"todos":[],"categories":[]}']) expect(parseData(raw)).toBeNull();
});

test('bad entries are dropped, orphaned todos go to Inbox, settings default', () => {
  const raw = JSON.stringify({
    version: 1,
    todos: [t('a'), null, 5, { id: 1 }, t('b', 'gone'), t('c', 'k')],
    categories: [{ id: 'k', name: 'K' }, null, { id: 2 }],
    settings: 'x',
  });
  const d = parseData(raw)!;
  expect(d.todos.map((x) => [x.id, x.categoryId])).toEqual([['a', 'inbox'], ['b', 'inbox'], ['c', 'k']]);
  expect(d.categories.map((c) => c.id)).toEqual(['k']);
  expect(d.settings.theme).toBe('system');
});
