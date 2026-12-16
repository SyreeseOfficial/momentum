import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { space, type, useColors } from '../theme';

// Centered empty state: one quiet icon over the message. The + button is the action.
// `done` is the all-clear version: the icon wears the accent and settles in with one spring.
export function EmptyState({ icon, message, done }: { icon: string; message: string; done?: boolean }) {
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
    </Animated.View>
  );
}
