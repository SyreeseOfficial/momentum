import { reorder } from '../logic/reorder';
import { AppData, Category, Settings, Todo } from './types';

export type Action =
  | { type: 'load'; data: AppData }
  | { type: 'add'; todos: Todo[] } // given in list order, first = top
  | { type: 'toggle'; id: string; now: number }
  | { type: 'delete'; ids: string[] }
  | { type: 'restore'; todos: Todo[] }
  | { type: 'addCategory'; category: Category }
  | { type: 'editCategory'; id: string; name: string; icon: string | null }
  | { type: 'removeCategory'; id: string } // its todos move to Inbox
  | { type: 'reorderCategories'; ids: string[] }
  | { type: 'moveTodos'; ids: string[]; categoryId: string }
  | { type: 'update'; id: string; patch: Partial<Pick<Todo, 'text' | 'notes' | 'categoryId' | 'date' | 'time' | 'important'>> }
  | { type: 'patchMany'; ids: string[]; patch: Partial<Pick<Todo, 'date' | 'important'>> } // select mode
  | { type: 'completeMany'; ids: string[]; now: number } // select mode: open todos only
  | { type: 'reorder'; ids: string[] } // one drag group, new top-to-bottom order
  | { type: 'setSettings'; patch: Partial<Settings> }
  | { type: 'autoDelete'; now: number }; // drop completed todos older than the setting

export function makeTodo(
  text: string,
  now: number,
  id: string,
  categoryId = 'inbox',
  extra: Partial<Pick<Todo, 'date' | 'time' | 'important'>> = {}
): Todo {
  return {
    id,
    text,
    categoryId,
    date: null,
    time: null,
    important: false,
    completed: false,
    completedAt: null,
    createdAt: now,
    order: 0,
    ...extra,
  };
}

// Time needs a date, so clearing the date clears the time.
const patchTodos = (todos: Todo[], ids: string[], patch: Partial<Todo>) =>
  todos.map((t) => {
    if (!ids.includes(t.id)) return t;
    const n = { ...t, ...patch };
    return n.date ? n : { ...n, time: null };
  });

export function reducer(state: AppData, a: Action): AppData {
  switch (a.type) {
    case 'load':
      return a.data;
    case 'add': {
      const top = Math.max(0, ...state.todos.map((t) => t.order));
      const n = a.todos.length;
      const added = a.todos.map((t, i) => ({ ...t, order: top + n - i }));
      return { ...state, todos: [...added, ...state.todos] };
    }
    case 'toggle':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id !== a.id
            ? t
            : t.completed
              ? { ...t, completed: false, completedAt: null }
              : { ...t, completed: true, completedAt: a.now }
        ),
      };
    case 'delete':
      return { ...state, todos: state.todos.filter((t) => !a.ids.includes(t.id)) };
    case 'restore': {
      const have = new Set(state.todos.map((t) => t.id));
      return { ...state, todos: [...state.todos, ...a.todos.filter((t) => !have.has(t.id))] };
    }
    case 'addCategory':
      return { ...state, categories: [...state.categories, a.category] };
    case 'editCategory':
      return {
        ...state,
        categories: state.categories.map((c) =>
          c.id === a.id ? { ...c, name: a.name, icon: a.icon } : c
        ),
      };
    case 'removeCategory':
      return {
        ...state,
        categories: state.categories.filter((c) => c.id !== a.id),
        todos: state.todos.map((t) => (t.categoryId === a.id ? { ...t, categoryId: 'inbox' } : t)),
      };
    case 'reorderCategories': {
      const by = new Map(state.categories.map((c) => [c.id, c]));
      const ordered = a.ids.flatMap((id) => by.get(id) ?? []);
      const rest = state.categories.filter((c) => !a.ids.includes(c.id));
      return { ...state, categories: [...ordered, ...rest] };
    }
    case 'moveTodos':
      return {
        ...state,
        todos: state.todos.map((t) => (a.ids.includes(t.id) ? { ...t, categoryId: a.categoryId } : t)),
      };
    case 'update':
      return { ...state, todos: patchTodos(state.todos, [a.id], a.patch) };
    case 'patchMany':
      return { ...state, todos: patchTodos(state.todos, a.ids, a.patch) };
    case 'completeMany':
      return {
        ...state,
        todos: state.todos.map((t) =>
          a.ids.includes(t.id) && !t.completed ? { ...t, completed: true, completedAt: a.now } : t
        ),
      };
    case 'reorder':
      return { ...state, todos: reorder(state.todos, a.ids) };
    case 'setSettings':
      return { ...state, settings: { ...state.settings, ...a.patch } };
    case 'autoDelete': {
      const days = state.settings.autoDeleteDays;
      if (!days) return state;
      const cutoff = a.now - days * 86400000;
      const keep = state.todos.filter((t) => !(t.completed && t.completedAt !== null && t.completedAt < cutoff));
      return keep.length === state.todos.length ? state : { ...state, todos: keep };
    }
  }
}
