import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { font, space, useColors } from '../theme';
import { Todo } from '../store/types';

type Props = { todo: Todo; onToggle: () => void; onDelete: () => void };

export function TodoRow({ todo, onToggle, onDelete }: Props) {
  const c = useColors();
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
  text: { flex: 1, fontSize: font.body },
  del: { width: 120, alignItems: 'center', justifyContent: 'center' },
});
