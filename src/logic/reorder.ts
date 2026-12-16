import { Todo } from '../store/types';

// `ids` = one drag group in its new top-to-bottom order. The group reuses its own
// `order` numbers (highest first), so nothing outside the group moves.
export function reorder(todos: Todo[], ids: string[]): Todo[] {
  const set = new Set(ids);
  const slots = todos.filter((t) => set.has(t.id)).map((t) => t.order).sort((a, b) => b - a);
  const next = new Map(ids.map((id, i) => [id, slots[i]]));
  return todos.map((t) => (next.has(t.id) ? { ...t, order: next.get(t.id)! } : t));
}
