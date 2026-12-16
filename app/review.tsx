import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../src/components/Header';
import { Press } from '../src/components/Press';
import { useUndo } from '../src/components/UndoHost';
import { addDays, formatRelativeLabel, isOverdue, nextWeekKey, resolveWeekStart, today as todayOf } from '../src/logic/dates';
import { countBetween, weekStartKey } from '../src/logic/stats';
import { useStore } from '../src/store/StoreProvider';
import { Todo } from '../src/store/types';
import { s } from '../src/strings';
import { radius, space, type, useColors } from '../src/theme';

const DAY = 86400000;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
type Item =
  | { kind: 'week'; n: number; titles: string[]; more: number }
  | { kind: 'head'; id: string; name: string; help?: string }
  | { kind: 'none'; text: string }
  | { kind: 'overdue'; todo: Todo }
  | { kind: 'stale'; todo: Todo };

// Weekly review: what got done, what is still overdue (one tap to reschedule), what has been sitting for a month.
export default function Review() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const showUndo = useUndo();
  const now = Date.now();
  const today = todayOf(new Date(now));
  const weekStart = resolveWeekStart(data.settings.weekStart);
  const weekFrom = weekStartKey(today, weekStart);
  const weekFromMs = new Date(`${weekFrom}T00:00:00`).getTime();

  const doneWeek = data.todos.filter((t) => t.completed && (t.completedAt ?? 0) >= weekFromMs).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const somedayId = data.categories.find((x) => x.name.trim().toLowerCase() === 'someday')?.id;
  const open = data.todos.filter((t) => !t.completed);
  const overdue = open.filter((t) => isOverdue(t, today)).sort((a, b) => (a.date! < b.date! ? -1 : 1));
  const stale = open
    .filter((t) => t.categoryId !== somedayId && (t.touchedAt ?? t.createdAt) < now - 30 * DAY)
    .sort((a, b) => (a.touchedAt ?? a.createdAt) - (b.touchedAt ?? b.createdAt));

  const items: Item[] = [
    // The log counts everything finished this week, even todos since deleted.
    { kind: 'week', n: countBetween(data.log, weekFrom, 7), titles: doneWeek.slice(0, 5).map((t) => t.text), more: Math.max(0, doneWeek.length - 5) },
    { kind: 'head', id: 'overdue', name: s.review.overdue },
    ...(overdue.length ? overdue.map((todo): Item => ({ kind: 'overdue', todo })) : [{ kind: 'none', text: s.empty.reviewOverdue } as Item]),
    { kind: 'head', id: 'stale', name: s.review.stale, help: stale.length ? s.review.staleHelp : undefined },
    ...(stale.length ? stale.map((todo): Item => ({ kind: 'stale', todo })) : [{ kind: 'none', text: s.empty.reviewStale } as Item]),
  ];

  const reschedule = (t: Todo, date: string) => dispatch({ type: 'patchMany', ids: [t.id], patch: { date }, now });
  const toSomeday = (t: Todo) => {
    let id = somedayId;
    if (!id) {
      id = newId();
      dispatch({ type: 'addCategory', category: { id, name: s.review.someday, icon: 'weather-night' } });
    }
    dispatch({ type: 'moveTodos', ids: [t.id], categoryId: id, now });
  };
  const trash = (t: Todo) => {
    dispatch({ type: 'delete', ids: [t.id], now });
    showUndo(s.deleted(1), () => dispatch({ type: 'restore', ids: [t.id] }));
  };

  const days = [
    { label: s.label.today, date: today },
    { label: s.label.tomorrow, date: addDays(today, 1) },
    { label: s.review.nextWeek, date: nextWeekKey(today, weekStart) },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={s.review.title} back />
      <FlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'overdue' || i.kind === 'stale' ? i.kind + i.todo.id : i.kind === 'head' ? i.id : i.kind === 'none' ? 'none' + i.text : 'week')}
        contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: insets.bottom + space.xl }}
        renderItem={({ item }) => {
          if (item.kind === 'week')
            return (
              <View style={{ gap: space.xs }}>
                <Text style={[type.title, { color: c.text }]}>{s.review.doneWeek(item.n)}</Text>
                {item.titles.map((t, i) => (
                  <Text key={i} numberOfLines={1} style={[type.body, { color: c.muted }]}>{t}</Text>
                ))}
                {item.more > 0 && <Text style={[type.caption, { color: c.muted }]}>{s.review.more(item.more)}</Text>}
              </View>
            );
          if (item.kind === 'head')
            return (
              <View style={{ paddingTop: space.xl, paddingBottom: space.sm }}>
                <Text style={[type.label, { color: c.muted }]} accessibilityRole="header">{item.name}</Text>
                {!!item.help && <Text style={[type.caption, { color: c.muted }]}>{item.help}</Text>}
              </View>
            );
          if (item.kind === 'none') return <Text style={[type.body, { color: c.muted }]}>{item.text}</Text>;
          const t = item.todo;
          return (
            <View style={[styles.card, { backgroundColor: c.surface }]}>
              <Press onPress={() => router.push({ pathname: '/create', params: { id: t.id } })} accessibilityRole="button" accessibilityLabel={`Edit todo: ${t.text}`}>
                <Text style={[type.body, { color: c.text }]} numberOfLines={2}>{t.text}</Text>
                {item.kind === 'overdue' && <Text style={[type.caption, { color: c.danger }]}>{formatRelativeLabel(t.date!, today)}</Text>}
              </Press>
              <View style={styles.actions}>
                {item.kind === 'overdue' ? (
                  days.map((d) => (
                    <Press key={d.date} onPress={() => reschedule(t, d.date)} accessibilityRole="button" accessibilityLabel={s.label.rescheduleTo(d.label, t.text)} style={[styles.chip, { backgroundColor: c.bg }]}>
                      <Text style={[type.body, { color: c.text }]}>{d.label}</Text>
                    </Press>
                  ))
                ) : (
                  <>
                    <Press onPress={() => toSomeday(t)} accessibilityRole="button" accessibilityLabel={`${s.label.moveToSomeday}: ${t.text}`} style={[styles.chip, { backgroundColor: c.bg }]}>
                      <MaterialCommunityIcons name="weather-night" size={18} color={c.text} />
                      <Text style={[type.body, { color: c.text }]}>{s.review.someday}</Text>
                    </Press>
                    <Press onPress={() => trash(t)} accessibilityRole="button" accessibilityLabel={`${s.label.deleteTodo}: ${t.text}`} style={[styles.chip, { backgroundColor: c.bg }]}>
                      <MaterialCommunityIcons name="trash-can-outline" size={18} color={c.danger} />
                      <Text style={[type.body, { color: c.danger }]}>{s.bar.delete}</Text>
                    </Press>
                  </>
                )}
              </View>
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.md, borderRadius: radius.md, gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill },
});
