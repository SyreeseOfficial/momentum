import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { s } from './strings';
import { phoneIs24h } from './logic/dates';
import { planReminders, Planned } from './logic/reminders';
import { useStore } from './store/StoreProvider';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

// Android 13+ will not show the permission prompt until the channels exist.
const ensureChannels = async () => {
  await Notifications.setNotificationChannelAsync('reminders', { name: 'Reminders', importance: Notifications.AndroidImportance.HIGH });
  await Notifications.setNotificationChannelAsync('nudge', { name: 'Overdue nudge', importance: Notifications.AndroidImportance.DEFAULT });
};

// Ask only at a moment of intent (saving a todo with a time, turning the nudge on). Returns whether we may notify.
export async function ensurePermission(): Promise<boolean> {
  try {
    await ensureChannels();
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
    return p.granted;
  } catch {
    return false;
  }
}

const TEST_ID = 'test';
// Settings > Test notification. Fires in a few seconds so there is time to lock the phone and see it as it will really look.
export async function sendTest(): Promise<boolean> {
  if (!(await ensurePermission())) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: TEST_ID,
      content: { title: s.appName, body: s.notif.test },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: 'reminders' },
    });
    return true;
  } catch {
    return false;
  }
}

// Replace everything scheduled with `planned`. Calls queue, so the newest plan always lands last.
let chain: Promise<void> = Promise.resolve();
export function applyPlan(planned: Planned[]) {
  chain = chain
    .then(async () => {
      const p = await Notifications.getPermissionsAsync();
      // Everything but a pending test notification (Settings), which must survive a sync.
      const all = await Notifications.getAllScheduledNotificationsAsync();
      await Promise.all(all.filter((n) => n.identifier !== TEST_ID).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
      if (!p.granted) return;
      await ensureChannels();
      for (const n of planned) {
        await Notifications.scheduleNotificationAsync({
          identifier: n.id,
          content: { title: n.title, body: n.body },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: n.channel },
        });
      }
    })
    .catch(() => {}); // a failed sync must not break the next one
}

// Keeps scheduled notifications in step with the todos. Call once, inside the store.
export function useReminders() {
  const { data, notice } = useStore();
  const { todos, settings } = data;
  const latest = useRef({ todos, settings, notice });
  latest.current = { todos, settings, notice };
  const sync = () => {
    const l = latest.current;
    if (l.notice === 'readFailed') return; // data is empty only because reading failed: do not wipe reminders
    applyPlan(planReminders(l.todos, l.settings, new Date(), phoneIs24h()));
  };
  // Debounced, so a burst of edits is one sync.
  useEffect(() => {
    const id = setTimeout(sync, 1000);
    return () => clearTimeout(id);
  }, [todos, settings.nudgeOn, settings.nudgeTime, notice]); // eslint-disable-line react-hooks/exhaustive-deps
  // Coming back to the app slides the 7-day nudge window forward.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && sync());
    return () => sub.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
