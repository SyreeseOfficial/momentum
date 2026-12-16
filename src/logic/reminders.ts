import { s } from '../strings';
import { Settings, Todo } from '../store/types';
import { addDays, formatTimeLabel, fromKey } from './dates';

export type Planned = { id: string; at: number; title: string; body: string; channel: 'reminders' | 'nudge' };

const NUDGE_DAYS = 7; // the nudge is scheduled this far ahead; opening the app slides the window
const MAX = 60; // Android is fine with more, but a short list keeps the sync fast

// Local date + 'HH:mm' -> epoch ms.
export const atTime = (dayKey: string, hhmm: string) => {
  const d = fromKey(dayKey);
  const [h, m] = hhmm.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};

// Every notification the phone should have scheduled right now.
// - one per open todo with a date and a time, at that time
// - one per coming day at the nudge time, only if something will be overdue by then
export function planReminders(todos: Todo[], settings: Pick<Settings, 'nudgeOn' | 'nudgeTime'>, now: Date, is24h: boolean): Planned[] {
  const open = todos.filter((t) => !t.completed);
  const timed: Planned[] = open
    .filter((t) => t.date && t.time)
    .map((t) => ({
      id: `todo-${t.id}`,
      at: atTime(t.date!, t.time!),
      title: t.text,
      body: s.notif.due(formatTimeLabel(t.time!, is24h)),
      channel: 'reminders' as const,
    }))
    .filter((p) => p.at > now.getTime())
    .sort((a, b) => a.at - b.at);

  const nudges: Planned[] = [];
  if (settings.nudgeOn) {
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    for (let i = 0; i < NUDGE_DAYS; i++) {
      const day = addDays(todayKey, i);
      const at = atTime(day, settings.nudgeTime);
      const n = open.filter((t) => t.date && t.date < day).length;
      if (at > now.getTime() && n > 0) nudges.push({ id: `nudge-${day}`, at, title: s.notif.overdueTitle, body: s.notif.overdue(n), channel: 'nudge' });
    }
  }
  // Nudges are few and matter most: keep them, trim the far-off todo reminders if needed.
  return [...timed.slice(0, MAX - nudges.length), ...nudges];
}
