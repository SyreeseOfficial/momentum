import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { formatDateLabel, formatTimeLabel, isOverdue, isTimePassed } from '../logic/dates';
import { font, space, useColors } from '../theme';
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
};

export function TodoRow({ todo, today, now, is24h, onToggle, onDelete, onOpen, onDrag }: Props) {
  const c = useColors();
  const overdue = isOverdue(todo, today);
  return (
    <ReanimatedSwipeable
      rightThreshold={100}
      overshootRight={false}
      onSwipeableOpen={onDelete}
      renderRightActions={() => (
        <View style={[styles.del, { backgroundColor: c.danger }]}>
          <MaterialCommunityIcons name="trash-can-outline" size={24} color="#fff" />
        </View>
      )}
    >
      <View style={[styles.row, { backgroundColor: c.bg, borderColor: c.border }]}>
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
        <Pressable
          onPress={onOpen}
          onLongPress={onDrag}
          delayLongPress={250}
          accessibilityRole="button"
          accessibilityLabel={`Edit todo: ${todo.text}`}
          style={styles.body}
        >
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.text,
              { color: todo.completed ? c.muted : c.text },
              todo.completed && { textDecorationLine: 'line-through' },
            ]}
          >
            {todo.text}
          </Text>
          {todo.date && (
            <Text style={{ fontSize: font.small, marginLeft: space.sm }}>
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
    paddingHorizontal: space.md,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, fontSize: font.body },
  del: { width: 120, alignItems: 'center', justifyContent: 'center' },
});
