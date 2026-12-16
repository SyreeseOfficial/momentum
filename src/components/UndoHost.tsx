import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Reanimated, { FadeOut, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { s } from '../strings';
import { lift, radius, space, type, useColors } from '../theme';
import { Press } from './Press';

const ADD_H = 56;
type Show = (msg: string, undo: () => void) => void;
const Ctx = createContext<Show>(() => {});
// Every destructive action calls this: a message and what Undo does.
export const useUndo = () => useContext(Ctx);

// One Undo bar for the whole app, so a delete on any screen (even one that closes) can be undone.
export function UndoProvider({ children }: { children: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [bar, setBar] = useState<{ msg: string; undo: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback<Show>((msg, undo) => {
    clearTimeout(timer.current);
    setBar({ msg, undo });
    timer.current = setTimeout(() => setBar(null), 5000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Ctx.Provider value={show}>
      <View style={{ flex: 1 }}>
        {children}
        {bar && (
          <Reanimated.View
            entering={SlideInDown.duration(200)}
            exiting={FadeOut.duration(150)}
            accessibilityLiveRegion="polite"
            style={[styles.snack, { bottom: insets.bottom + ADD_H + space.md * 2, backgroundColor: c.text }]}
          >
            <Text style={[type.body, { color: c.bg, flex: 1 }]}>{bar.msg}</Text>
            <Press
              accessibilityRole="button"
              accessibilityLabel={s.label.undo}
              hitSlop={8}
              onPress={() => {
                clearTimeout(timer.current);
                bar.undo();
                setBar(null);
              }}
            >
              <Text style={[type.strong, { color: c.bg }]}>{s.label.undo.toUpperCase()}</Text>
            </Press>
          </Reanimated.View>
        )}
      </View>
    </Ctx.Provider>
  );
}

const styles = StyleSheet.create({
  snack: {
    position: 'absolute',
    left: space.screen,
    right: space.screen,
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.md,
    elevation: lift.high,
  },
});
