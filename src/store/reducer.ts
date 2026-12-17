import { reorder } from '../logic/reorder';
import { bump } from '../logic/stats';
import { AppData, Category, Settings, Todo } from './types';

export const TRASH_DAYS = 30;
const DAY = 86400000;

export type Action =
  | { type: 'load'; data: AppData }
  | { type: 'add'; todos: Todo[] } // given in list order, first = top
  | { type: 'toggle'; id: string; now: number }
  | { type: 'delete'; ids: string[]; now: number } // goes to the Trash
  | { type: 'restore'; ids: string[] } // back out of the Trash
  | { type: 'purge'; ids: string[] } // out of the Trash for good
  | { type: 'addCategory'; category: Category }
  | { type: 'editCategory'; id: string; name: string; icon: string | null }
  | { type: 'removeCategory'; id: string } // its todos move to Inbox
  | { type: 'restoreCategory'; category: Category; index: number; todoIds: string[] } // undo of removeCategory
  | { type: 'reorderCategories'; ids: string[] }
  | { type: 'moveTodos'; ids: string[]; categoryId: string; now?: number }
  | { type: 'update'; id: string; patch: Partial<Pick<Todo, 'text' | 'notes' | 'subtasks' | 'categoryId' | 'date' | 'time' | 'important'>>; now?: number }
  | { type: 'patchMany'; ids: string[]; patch: Partial<Pick<Todo, 'date' | 'important'>>; now?: number } // select mode
  | { type: 'toggleSubtask'; id: string; subId: string; now?: number }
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

// A fresh copy: open, new ids, steps unticked. It is added to the top like any new todo.
export function duplicateTodo(t: Todo, now: number, id: string, stepId: () => string): Todo {
  const { touchedAt, ...rest } = t;
  return { ...rest, id, completed: false, completedAt: null, createdAt: now, subtasks: t.subtasks?.map((x) => ({ ...x, id: stepId(), done: false })) };
}

// Time needs a date, so clearing the date clears the time.
// `now`, when given, marks the todo as touched (the stale hint reads it).
const patchTodos = (todos: Todo[], ids: string[], patch: Partial<Todo>, now?: number) =>
  todos.map((t) => {
    if (!ids.includes(t.id)) return t;
    const n = { ...t, ...patch, ...(now ? { touchedAt: now } : {}) };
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
    case 'toggle': {
      const t = state.todos.find((x) => x.id === a.id);
      if (!t) return state;
      // The log counts completions per day; unticking takes the count back from the day it was ticked.
      const log = t.completed ? (t.completedAt === null ? state.log : bump(state.log, t.completedAt, -1)) : bump(state.log, a.now, 1);
      const next = t.completed ? { ...t, completed: false, completedAt: null } : { ...t, completed: true, completedAt: a.now };
      return { ...state, log, todos: state.todos.map((x) => (x.id === a.id ? next : x)) };
    }
    case 'delete': {
      const gone = state.todos.filter((t) => a.ids.includes(t.id));
      if (!gone.length) return state;
      return {
        ...state,
        todos: state.todos.filter((t) => !a.ids.includes(t.id)),
        trash: [...gone.map((todo) => ({ todo, deletedAt: a.now })), ...state.trash],
      };
    }
    case 'restore': {
      const back = state.trash.filter((x) => a.ids.includes(x.todo.id));
      if (!back.length) return state;
      const have = new Set(state.todos.map((t) => t.id));
      // A todo whose category was removed meanwhile goes to Inbox.
      const cats = new Set(state.categories.map((c) => c.id));
      const todos = back.map((x) => x.todo).filter((t) => !have.has(t.id)).map((t) => (t.categoryId === 'inbox' || cats.has(t.categoryId) ? t : { ...t, categoryId: 'inbox' }));
      return { ...state, todos: [...state.todos, ...todos], trash: state.trash.filter((x) => !a.ids.includes(x.todo.id)) };
    }
    case 'purge':
      return { ...state, trash: state.trash.filter((x) => !a.ids.includes(x.todo.id)) };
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
    case 'restoreCategory': {
      if (state.categories.some((c) => c.id === a.category.id)) return state;
      const categories = [...state.categories];
      categories.splice(Math.min(a.index, categories.length), 0, a.category);
      return {
        ...state,
        categories,
        todos: state.todos.map((t) => (a.todoIds.includes(t.id) ? { ...t, categoryId: a.category.id } : t)),
      };
    }
    case 'reorderCategories': {
      const by = new Map(state.categories.map((c) => [c.id, c]));
      const ordered = a.ids.flatMap((id) => by.get(id) ?? []);
      const rest = state.categories.filter((c) => !a.ids.includes(c.id));
      return { ...state, categories: [...ordered, ...rest] };
    }
    case 'moveTodos':
      return {
        ...state,
        todos: patchTodos(state.todos, a.ids, { categoryId: a.categoryId }, a.now),
      };
    case 'update':
      return { ...state, todos: patchTodos(state.todos, [a.id], a.patch, a.now) };
    case 'patchMany':
      return { ...state, todos: patchTodos(state.todos, a.ids, a.patch, a.now) };
    case 'toggleSubtask':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id !== a.id
            ? t
            : { ...t, ...(a.now ? { touchedAt: a.now } : {}), subtasks: t.subtasks?.map((x) => (x.id === a.subId ? { ...x, done: !x.done } : x)) }
        ),
      };
    case 'completeMany': {
      const fresh = state.todos.filter((t) => a.ids.includes(t.id) && !t.completed);
      if (!fresh.length) return state;
      return {
        ...state,
        log: bump(state.log, a.now, fresh.length),
        todos: state.todos.map((t) => (a.ids.includes(t.id) && !t.completed ? { ...t, completed: true, completedAt: a.now } : t)),
      };
    }
    case 'reorder':
      return { ...state, todos: reorder(state.todos, a.ids) };
    case 'setSettings':
      return { ...state, settings: { ...state.settings, ...a.patch } };
    case 'autoDelete': {
      // Trash empties itself after TRASH_DAYS; completed todos are dropped for good after the user's setting.
      const trash = state.trash.filter((x) => a.now - x.deletedAt < TRASH_DAYS * DAY);
      const days = state.settings.autoDeleteDays;
      const cutoff = days ? a.now - days * DAY : -Infinity;
      const keep = state.todos.filter((t) => !(t.completed && t.completedAt !== null && t.completedAt < cutoff));
      if (trash.length === state.trash.length && keep.length === state.todos.length) return state;
      return { ...state, trash, todos: keep };
    }
  }
}
