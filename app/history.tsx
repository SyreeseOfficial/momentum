import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../src/components/Header';
import { Press } from '../src/components/Press';
import { dateKey, formatDateLabel, fromKey, resolveWeekStart, today as todayOf } from '../src/logic/dates';
import { weeklyCounts } from '../src/logic/stats';
import { useStore } from '../src/store/StoreProvider';
import { Todo } from '../src/store/types';
import { s } from '../src/strings';
import { radius, space, type, useColors } from '../src/theme';

const WEEKS = 8;
const BAR_H = 96;
type Item = { kind: 'day'; key: string; label: string; n: number; missing: number } | { kind: 'todo'; todo: Todo };

// What got finished, by day, with a small per-week bar chart on top.
export default function History() {
  const { data } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const today = todayOf();
  const weeks = weeklyCounts(data.log, today, resolveWeekStart(data.settings.weekStart), WEEKS);
  const max = Math.max(1, ...weeks.map((w) => w.n));

  const done = data.todos.filter((t) => t.completed && t.completedAt !== null).sort((a, b) => b.completedAt! - a.completedAt!);
  const items: Item[] = [];
  let last = '';
  for (const todo of done) {
    const key = dateKey(new Date(todo.completedAt!));
    if (key !== last) {
      last = key;
      const here = done.filter((t) => dateKey(new Date(t.completedAt!)) === key).length;
      // The log outlives deleted todos, so it can be higher than what is still listed.
      items.push({ kind: 'day', key, label: formatDateLabel(key, today), n: Math.max(data.log[key] ?? 0, here), missing: Math.max(0, (data.log[key] ?? 0) - here) });
    }
    items.push({ kind: 'todo', todo });
  }
  const chartLabel = `${s.history.perWeek}: ${weeks.map((w) => `${w.n}`).join(', ')}, oldest to newest`;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={s.history.title} back />
      <FlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'day' ? 'd' + i.key : i.todo.id)}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.xl }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: space.screen, paddingBottom: space.md }}>
            <Text style={[type.label, { color: c.muted, marginBottom: space.sm }]} accessibilityRole="header">{s.history.perWeek}</Text>
            <View style={styles.chart} accessible accessibilityLabel={chartLabel}>
              {weeks.map((w, i) => {
                const now = i === WEEKS - 1;
                const d = fromKey(w.start);
                return (
                  <View key={w.start} style={styles.col}>
                    <Text style={[type.caption, { color: now ? c.text : c.muted }]}>{w.n}</Text>
                    <View style={{ height: BAR_H, justifyContent: 'flex-end' }}>
                      <View style={{ width: 16, height: Math.max(2, (w.n / max) * BAR_H), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: c.accent, opacity: now ? 1 : 0.4 }} />
                    </View>
                    <Text style={[type.caption, { color: c.muted }]}>{now ? s.history.now : `${d.getMonth() + 1}/${d.getDate()}`}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={[type.body, { color: c.muted, textAlign: 'center', paddingTop: space.xl, paddingHorizontal: space.xl }]}>{s.empty.history}</Text>}
        renderItem={({ item }) =>
          item.kind === 'day' ? (
            <View style={{ paddingHorizontal: space.screen, paddingTop: space.lg, paddingBottom: space.sm }}>
              <Text style={[type.label, { color: c.muted }]} accessibilityRole="header">{s.history.day(item.label, item.n)}</Text>
              {item.missing > 0 && <Text style={[type.caption, { color: c.muted }]}>{s.history.cleared(item.missing)}</Text>}
            </View>
          ) : (
            <Press
              onPress={() => router.push({ pathname: '/create', params: { id: item.todo.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Edit todo: ${item.todo.text}`}
              style={[styles.row, { backgroundColor: c.surface }]}
            >
              <Text numberOfLines={1} style={[type.body, { color: c.muted, textDecorationLine: 'line-through' }]}>{item.todo.text}</Text>
            </Press>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { alignItems: 'center', gap: space.xs },
  row: { marginHorizontal: space.screen, marginBottom: space.sm, minHeight: 48, paddingHorizontal: space.md, justifyContent: 'center', borderRadius: radius.md },
});
