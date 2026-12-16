import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { formatDateLabel, formatTimeLabel, isOverdue, isTimePassed } from '../logic/dates';
import { space, type, useColors } from '../theme';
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
};

export function TodoRow({ todo, today, now, is24h, onToggle, onDelete, onOpen, onDrag, selecting, selected, onSelect }: Props) {
  const c = useColors();
  const overdue = isOverdue(todo, today);
  return (
    <ReanimatedSwipeable
      enabled={!selecting}
      rightThreshold={100}
      overshootRight={false}
      onSwipeableOpen={onDelete}
      renderRightActions={() => (
        <View style={[styles.del, { backgroundColor: c.danger }]}>
          <MaterialCommunityIcons name="trash-can-outline" size={24} color={c.onDanger} />
        </View>
      )}
    >
      <View style={[styles.row, { backgroundColor: c.bg, borderColor: c.border }]}>
        {selecting ? (
          <MaterialCommunityIcons
            name={selected ? 'check-circle' : 'circle-outline'}
            size={26}
            color={selected ? c.accentText : c.muted}
          />
        ) : (
          <Pressable
            onPress={onToggle}
            hitSlop={8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: todo.completed }}
            accessibilityLabel={todo.completed ? 'Restore todo' : 'Complete todo'}
          >
            <MaterialCommunityIcons
              name={todo.completed ? 'checkbox-marked-outline' : 'checkbox-blank-outline'}
              size={26}
              color={todo.completed ? c.muted : c.text}
            />
          </Pressable>
        )}
        <Pressable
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
              <Text style={{ color: overdue ? c.danger : c.muted }}>{formatDateLabel(todo.date, today)}</Text>
              {todo.time && (
                <Text style={{ color: isTimePassed(todo, now) ? c.danger : c.muted }}>
                  {' '}
                  {formatTimeLabel(todo.time, is24h)}
                </Text>
              )}
            </Text>
          )}
        </Pressable>
      </View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.screen,
    paddingVertical: space.cozy,
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
  del: { width: 120, alignItems: 'center', justifyContent: 'center' },
});
