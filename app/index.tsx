import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabStrip } from '../src/components/TabStrip';
import { openCount } from '../src/logic/openCount';
import { TodoRow } from '../src/components/TodoRow';
import { useStore } from '../src/store/StoreProvider';
import { Todo } from '../src/store/types';
import { s } from '../src/strings';
import { font, space, useColors } from '../src/theme';

type Item = { kind: 'todo'; todo: Todo } | { kind: 'completed-header' };

export default function Main() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('inbox'); // app opens on Inbox
  const [showCompleted, setShowCompleted] = useState(false);
  // Todos just ticked stay in place (struck through) for 1 second, then move to Completed.
  const [lingering, setLingering] = useState<string[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [undo, setUndo] = useState<{ todos: Todo[]; msg: string } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => {
    Object.values(timers.current).forEach(clearTimeout);
    clearTimeout(undoTimer.current);
  }, []);

  const toggle = (t: Todo) => {
    clearTimeout(timers.current[t.id]);
    dispatch({ type: 'toggle', id: t.id, now: Date.now() });
    if (!t.completed) {
      setLingering((l) => [...l, t.id]);
      timers.current[t.id] = setTimeout(() => setLingering((l) => l.filter((x) => x !== t.id)), 1000);
    } else {
      setLingering((l) => l.filter((x) => x !== t.id));
    }
  };

  const remove = (t: Todo) => {
    dispatch({ type: 'delete', ids: [t.id] });
    setUndo({ todos: [t], msg: s.deleted(1) });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 3000);
  };

  const tabs = [{ id: 'all', name: 'All' }, { id: 'inbox', name: 'Inbox' }, ...data.categories].map((x) => ({
    id: x.id,
    name: x.name,
    count: data.settings.showTabCounts ? openCount(data.todos, x.id) : undefined,
  }));
  // If the current category was removed, fall back to Inbox.
  const current = tabs.some((x) => x.id === tab) ? tab : 'inbox';
  const shown = data.todos.filter((t) => current === 'all' || t.categoryId === current);

  const byOrder = [...shown].sort((a, b) => b.order - a.order);
  const open = byOrder.filter((t) => !t.completed || lingering.includes(t.id));
  const done = byOrder
    .filter((t) => t.completed && !lingering.includes(t.id))
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  const items: Item[] = open.map((todo) => ({ kind: 'todo', todo }));
  if (done.length) {
    items.push({ kind: 'completed-header' });
    if (showCompleted) done.forEach((todo) => items.push({ kind: 'todo', todo }));
  }

  const message =
    shown.length === 0 ? s.empty.page : open.length === 0 ? s.empty.allDone : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TabStrip tabs={tabs} current={current} onSelect={setTab} />
      <FlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'todo' ? i.todo.id : 'completed-header')}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          message ? <Text style={[styles.empty, { color: c.muted }]}>{message}</Text> : undefined
        }
        contentContainerStyle={{ paddingBottom: 120 }}
        renderItem={({ item }) =>
          item.kind === 'todo' ? (
            <TodoRow todo={item.todo} onToggle={() => toggle(item.todo)} onDelete={() => remove(item.todo)} />
          ) : (
            <Pressable
              onPress={() => setShowCompleted((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={`Completed, ${done.length} todos`}
              style={[styles.header, { borderColor: c.border }]}
            >
              <Text style={{ color: c.muted, fontSize: font.body, flex: 1 }}>Completed ({done.length})</Text>
              <MaterialCommunityIcons name={showCompleted ? 'chevron-up' : 'chevron-down'} size={24} color={c.muted} />
            </Pressable>
          )
        }
      />

      {undo && (
        <View style={[styles.snack, { bottom: insets.bottom + 90, backgroundColor: c.text }]}>
          <Text style={{ color: c.bg, flex: 1 }}>{undo.msg}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={s.label.undo}
            onPress={() => {
              dispatch({ type: 'restore', todos: undo.todos });
              clearTimeout(undoTimer.current);
              setUndo(null);
            }}
          >
            <Text style={{ color: c.accent, fontWeight: '700' }}>{s.label.undo.toUpperCase()}</Text>
          </Pressable>
        </View>
      )}

      {/* Temporary entry: replaced by the hamburger menu in Step 5. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={s.label.manageCategories}
        onPress={() => router.push('/categories')}
        style={{ padding: space.md, paddingBottom: space.md + insets.bottom, alignItems: 'center' }}
      >
        <Text style={{ color: c.accent, fontSize: font.body }}>{s.label.manageCategories}</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={s.label.addTodo}
        onPress={() => router.push('/create')}
        style={[styles.fab, { backgroundColor: c.accent, bottom: insets.bottom + space.lg }]}
      >
        <MaterialCommunityIcons name="plus" size={30} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { padding: space.lg, fontSize: font.body, textAlign: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  fab: {
    position: 'absolute',
    right: space.lg,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  snack: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    borderRadius: 8,
    elevation: 8,
  },
});
