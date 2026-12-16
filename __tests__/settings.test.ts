import { makeTodo, reducer } from '../src/store/reducer';
import { emptyData } from '../src/store/types';

const DAY = 86400000;
const done = (id: string, at: number) => ({ ...makeTodo(id, 1, id), completed: true, completedAt: at });

test('autoDelete removes only completed todos older than the setting', () => {
  const now = 100 * DAY;
  let s = { ...emptyData(), todos: [done('old', now - 8 * DAY), done('new', now - 3 * DAY), makeTodo('open', 1, 'open')] };
  expect(reducer(s, { type: 'autoDelete', now })).toBe(s); // off by default
  s = reducer(s, { type: 'setSettings', patch: { autoDeleteDays: 7 } });
  expect(reducer(s, { type: 'autoDelete', now }).todos.map((t) => t.id)).toEqual(['new', 'open']);
});

test('accent defaults to amber and can be changed', () => {
  const s = emptyData();
  expect(s.settings.accent).toBe('amber');
  expect(reducer(s, { type: 'setSettings', patch: { accent: 'green' } }).settings.accent).toBe('green');
});
