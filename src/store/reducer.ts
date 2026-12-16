import { AppData, Todo } from './types';

export type Action =
  | { type: 'load'; data: AppData }
  | { type: 'add'; todos: Todo[] } // given in list order, first = top
  | { type: 'toggle'; id: string; now: number }
  | { type: 'delete'; ids: string[] }
  | { type: 'restore'; todos: Todo[] };

export function makeTodo(text: string, now: number, id: string): Todo {
  return {
    id,
    text,
    categoryId: 'inbox',
    date: null,
    time: null,
    important: false,
    completed: false,
    completedAt: null,
    createdAt: now,
    order: 0,
  };
}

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
  }
}
