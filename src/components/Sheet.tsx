import { Press } from './Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Modal, ScrollView, Text, ToastAndroid, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { tick, warn } from '../haptics';
import { s } from '../strings';
import { radius, space, type, useColors } from '../theme';

// hold: the option only runs after the finger stays down (a ring fills), for things that are hard to undo.
export type SheetOption = { label: string; icon: string; onPress: () => void; hold?: boolean };

const HOLD_MS = 700;
const RING = 32;
const STROKE = 3;

// Simple bottom list for picking one option (move to category, set date).
export function Sheet({ title, options, onClose }: { title: string; options: SheetOption[]; onClose: () => void }) {
  const c = useColors();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Press style={{ flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' }} onPress={onClose} accessibilityLabel="Close">
        <Press style={{ backgroundColor: c.surface, maxHeight: '70%', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }}>
          <Text style={[type.label, { color: c.muted, padding: space.screen, paddingBottom: space.sm }]}>{title}</Text>
          <ScrollView>
            {options.map((o) =>
              o.hold ? (
                <HoldRow key={o.label} option={o} />
              ) : (
                <Press
                  key={o.label}
                  onPress={o.onPress}
                  accessibilityRole="button"
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: space.screen, gap: space.md }}
                >
                  <MaterialCommunityIcons name={o.icon as any} size={22} color={c.text} />
                  <Text style={[type.body, { color: c.text }]}>{o.label}</Text>
                </Press>
              ),
            )}
            <View style={{ height: space.lg }} />
          </ScrollView>
        </Press>
      </Press>
    </Modal>
  );
}

// A ring that fills clockwise from the top as `p` goes 0 to 1: two half-rings, each clipped to its half.
// (The app has no SVG library; a half-ring is a circle with two colored borders, turned.)
function Ring({ p, color, track, children }: { p: SharedValue<number>; color: string; track: string; children: React.ReactNode }) {
  const right = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.min(p.value, 0.5) * 360 - 135}deg` }] }));
  const left = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.max(p.value - 0.5, 0) * 360 - 135}deg` }] }));
  const disc = { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: STROKE, borderColor: 'transparent' } as const;
  return (
    <View style={{ width: RING, height: RING, marginHorizontal: -5, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[disc, { borderColor: track }]} />
      <View style={{ position: 'absolute', left: RING / 2, width: RING / 2, height: RING, overflow: 'hidden' }}>
        <Animated.View style={[disc, { left: -RING / 2, borderTopColor: color, borderRightColor: color }, right]} />
      </View>
      <View style={{ position: 'absolute', left: 0, width: RING / 2, height: RING, overflow: 'hidden' }}>
        <Animated.View style={[disc, { left: 0, borderBottomColor: color, borderLeftColor: color }, left]} />
      </View>
      {children}
    </View>
  );
}

// Press and hold: haptic on touch, the ring fills over HOLD_MS, a firmer haptic and the action at the end. Letting go early cancels.
// A tap only shows the hint. With a screen reader on, one activation runs it (holding is not possible there).
function HoldRow({ option }: { option: SheetOption }) {
  const c = useColors();
  const p = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fired = useRef(false);
  const [reader, setReader] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setReader).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setReader);
    return () => { sub.remove(); clearTimeout(timer.current); };
  }, []);
  const fire = () => {
    if (fired.current) return;
    fired.current = true;
    clearTimeout(timer.current);
    warn();
    option.onPress();
  };
  const cancel = () => {
    clearTimeout(timer.current);
    p.value = withTiming(0, { duration: 150 });
  };
  return (
    <Press
      onPressIn={() => {
        if (fired.current) return;
        tick();
        p.value = withTiming(1, { duration: HOLD_MS, easing: Easing.linear });
        timer.current = setTimeout(fire, HOLD_MS);
      }}
      onPressOut={() => !fired.current && cancel()}
      onPress={() => (reader ? fire() : !fired.current && ToastAndroid.show(s.label.holdHint, ToastAndroid.SHORT))}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityHint={s.label.holdHint}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: space.screen, gap: space.md }}
    >
      <Ring p={p} color={c.danger} track={c.border}>
        <MaterialCommunityIcons name={option.icon as any} size={18} color={c.danger} />
      </Ring>
      <Text style={[type.body, { color: c.danger }]}>{s.label.holdToDelete}</Text>
    </Press>
  );
}
