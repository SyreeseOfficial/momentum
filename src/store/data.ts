import { logFromTodos } from '../logic/stats';
import { s as str } from '../strings';
import { AppData, emptyData } from './types';

const isObj = (x: any) => x !== null && typeof x === 'object';

// Returns null for anything that is not our saved format (corrupt, other version).
// Bad entries inside valid data are dropped; todos pointing at a missing category go to Inbox.
export function parseData(raw: string | null): AppData | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (d && d.version === 1 && Array.isArray(d.todos) && Array.isArray(d.categories)) {
      const categories = d.categories.filter((c: any) => isObj(c) && typeof c.id === 'string' && typeof c.name === 'string');
      const ids = new Set(categories.map((c: any) => c.id));
      const todos = d.todos
        .filter((t: any) => isObj(t) && typeof t.id === 'string' && typeof t.text === 'string')
        .map((t: any) => (t.categoryId === 'inbox' || ids.has(t.categoryId) ? t : { ...t, categoryId: 'inbox' }));
      const trash = (Array.isArray(d.trash) ? d.trash : []).filter(
        (x: any) => isObj(x) && isObj(x.todo) && typeof x.todo.id === 'string' && typeof x.todo.text === 'string' && typeof x.deletedAt === 'number',
      );
      // Old saves have no log: rebuild it from the completed todos still around.
      const log = isObj(d.log) && !Array.isArray(d.log) ? d.log : logFromTodos(todos);
      const base = emptyData().settings;
      const st = isObj(d.settings) ? d.settings : {};
      const settings = {
        ...base,
        ...st,
        // nested values: fill what is missing so a partial save can't crash the UI
        timePresets: { ...base.timePresets, ...(isObj(st.timePresets) ? st.timePresets : {}) },
        collapsed: Array.isArray(st.collapsed) ? st.collapsed.filter((x: any) => typeof x === 'string') : base.collapsed,
      };
      return { ...emptyData(), ...d, todos, categories, settings, trash, log };
    }
  } catch {}
  return null;
}

// What a fresh install starts with: one todo whose checklist teaches the gestures.
export function sampleData(now = Date.now()): AppData {
  const d = emptyData();
  d.todos = [
    {
      id: 'sample',
      text: str.sample.text,
      notes: str.sample.notes,
      subtasks: str.sample.subtasks.map((text, i) => ({ id: `sample-${i}`, text, done: false })),
      categoryId: 'inbox',
      date: null,
      time: null,
      important: false,
      completed: false,
      completedAt: null,
      createdAt: now,
      order: 1,
    },
  ];
  return d;
}
