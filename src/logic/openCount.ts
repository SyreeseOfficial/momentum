import { Todo } from '../store/types';

// Open (not completed) todos in a tab. 'all' counts everything.
export const openCount = (todos: Todo[], tabId: string) =>
  todos.filter((t) => !t.completed && (tabId === 'all' || t.categoryId === tabId)).length;
