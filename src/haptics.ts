import * as Haptics from 'expo-haptics';

// One switch for every haptic in the app (Settings > Haptics). StoreProvider keeps it in step with the setting.
let on = true;
export const setHaptics = (v: boolean) => {
  on = v;
};
const run = (f: () => Promise<void>) => {
  if (on) f().catch(() => {});
};
export const tick = () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)); // saved, ticked
export const warn = () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)); // a hold-to-confirm landed
export const pick = () => run(() => Haptics.selectionAsync());
