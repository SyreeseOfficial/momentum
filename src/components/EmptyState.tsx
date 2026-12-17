import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { radius, space, type, useColors } from '../theme';
import { Press } from './Press';

// Centered empty state: one quiet icon over the message. The + button is the action.
// `done` is the all-clear version: the icon wears the accent and settles in with one spring.
// `action` is the one thing to do about it, as a button.
export function EmptyState({ icon, message, done, action }: { icon: string; message: string; done?: boolean; action?: { label: string; onPress: () => void } }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const scale = useSharedValue(done && !reduce ? 0.6 : 1);
  useEffect(() => {
    if (done && !reduce) scale.value = withSpring(1, { stiffness: 220, damping: 12 });
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View entering={FadeIn.duration(250)} style={{ alignItems: 'center', paddingTop: space.xl * 2, paddingHorizontal: space.xl, gap: space.md }}>
      <Animated.View style={pop}>
        <MaterialCommunityIcons name={icon as any} size={done ? 64 : 48} color={done ? c.accentText : c.border} />
      </Animated.View>
      <Text style={[type.body, { color: c.muted, textAlign: 'center' }]}>{message}</Text>
      {action && (
        <Press
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={{ minHeight: 48, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', marginTop: space.sm }}
        >
          <Text style={[type.strong, { color: c.onAccent }]}>{action.label}</Text>
        </Press>
      )}
    </Animated.View>
  );
}
