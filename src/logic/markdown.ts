import { formatTimeLabel } from './dates';
import { AppData, Todo } from '../store/types';

const box = (t: { completed?: boolean; done?: boolean }) => (t.completed || t.done ? '[x]' : '[ ]');

function line(t: Todo, is24h: boolean) {
  const when = t.date ? ` (${t.date}${t.time ? ' ' + formatTimeLabel(t.time, is24h) : ''})` : '';
  const out = [`- ${box(t)} ${t.text}${when}${t.important ? ' #important' : ''}`];
  for (const x of t.subtasks ?? []) out.push(`    - ${box(x)} ${x.text}`);
  for (const n of (t.notes ?? '').split('\n').filter((l) => l.trim())) out.push(`    > ${n.trim()}`);
  return out.join('\n');
}

// Obsidian-friendly: one heading per category, "- [ ]" checklist items, subtasks nested, notes as quotes.
export function toMarkdown(data: Pick<AppData, 'todos' | 'categories'>, is24h = true): string {
  const groups = [{ id: 'inbox', name: 'Inbox' }, ...data.categories];
  const parts = groups.flatMap((g) => {
    const list = data.todos.filter((t) => t.categoryId === g.id);
    if (!list.length) return [];
    // Open todos first, newest order on top (matches the app), then completed.
    const sorted = [...list].sort((a, b) => Number(a.completed) - Number(b.completed) || b.order - a.order);
    return [`## ${g.name}\n\n${sorted.map((t) => line(t, is24h)).join('\n')}`];
  });
  return `# Momentum\n\n${parts.join('\n\n')}\n`;
}
