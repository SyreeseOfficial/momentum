import { ComponentProps } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useColors } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Every touchable: Android ripple plus a small spring scale (skipped for reduced motion).
export function Press({ style, onPressIn, onPressOut, ...rest }: ComponentProps<typeof Pressable>) {
  const c = useColors();
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      android_ripple={{ color: c.pressed }}
      onPressIn={(e) => {
        if (!reduce) scale.value = withSpring(0.97, { stiffness: 500, damping: 30 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, { stiffness: 500, damping: 30 });
        onPressOut?.(e);
      }}
      style={[style as any, anim]}
      {...rest}
    />
  );
}
