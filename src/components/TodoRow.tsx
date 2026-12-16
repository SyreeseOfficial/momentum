import { Press } from './Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { formatRelativeLabel, formatTimeLabel, isOverdue, isTimePassed } from '../logic/dates';
import { radius, space, type, useColors } from '../theme';
import { Todo } from '../store/types';

type Props = {
  todo: Todo;
  today: string;
  now: Date;
  is24h: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onOpen: () => void;
  onDrag?: () => void; // present only when this row may be dragged (hold to start)
  selecting?: boolean; // select mode: tap selects, no swipe, no drag, no edit
  selected?: boolean;
  onSelect?: () => void;
  noSwipe?: boolean; // no swipe-to-delete (calendar day list has no Undo bar)
};

export function TodoRow({ todo, today, now, is24h, onToggle, onDelete, onOpen, onDrag, selecting, selected, onSelect, noSwipe }: Props) {
  const c = useColors();
  const overdue = isOverdue(todo, today);
  return (
    <View style={styles.card}>
    <ReanimatedSwipeable
      enabled={!selecting && !noSwipe}
      rightThreshold={100}
      overshootRight={false}
      onSwipeableOpen={onDelete}
      renderRightActions={() => (
        <View style={[styles.del, { backgroundColor: c.danger }]}>
          <MaterialCommunityIcons name="trash-can-outline" size={24} color={c.onDanger} />
        </View>
      )}
    >
      <View style={[styles.row, { backgroundColor: selected ? c.pressed : c.surface }]}>
        {selecting ? (
          <MaterialCommunityIcons
            name={selected ? 'check-circle' : 'circle-outline'}
            size={28}
            color={selected ? c.accentText : c.muted}
          />
        ) : (
          <Press
            onPress={onToggle}
            hitSlop={8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: todo.completed }}
            accessibilityLabel={todo.completed ? 'Restore todo' : 'Complete todo'}
          >
            <CheckIcon done={todo.completed} />
          </Press>
        )}
        <Press
          onPress={selecting ? onSelect : onOpen}
          onLongPress={selecting ? undefined : onDrag}
          delayLongPress={250}
          accessibilityRole={selecting ? 'checkbox' : 'button'}
          accessibilityState={selecting ? { checked: !!selected } : undefined}
          accessibilityLabel={`${selecting ? 'Select' : 'Edit'} todo: ${todo.text}`}
          style={styles.body}
        >
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              type.body,
              styles.text,
              { color: todo.completed ? c.muted : c.text },
              todo.completed && { textDecorationLine: 'line-through' },
            ]}
          >
            {todo.text}
          </Text>
          {todo.date && (
            <Text style={[type.caption, { marginLeft: space.sm }]}>
              <Text style={{ color: overdue ? c.danger : c.muted }}>{formatRelativeLabel(todo.date, today)}</Text>
              {todo.time && (
                <Text style={{ color: isTimePassed(todo, now) ? c.danger : c.muted }}>
                  {' '}
                  {formatTimeLabel(todo.time, is24h)}
                </Text>
              )}
            </Text>
          )}
        </Press>
      </View>
    </ReanimatedSwipeable>
    </View>
  );
}

// Round tick that pops when a todo is completed.
function CheckIcon({ done }: { done: boolean }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (done && !reduce) scale.value = withSequence(withSpring(0.7, { duration: 80 }), withSpring(1, { stiffness: 400, damping: 12 }));
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={anim}>
      <MaterialCommunityIcons name={done ? 'check-circle' : 'circle-outline'} size={28} color={done ? c.accentText : c.muted} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.cozy,
    minHeight: 56,
  },
  card: { marginHorizontal: space.screen, marginBottom: space.sm, borderRadius: radius.md, overflow: 'hidden' },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
  del: { width: 120, alignItems: 'center', justifyContent: 'center' },
});
