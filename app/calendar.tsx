import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DayTimeline } from '../src/components/DayTimeline';
import { Header, IconButton } from '../src/components/Header';
import { Press } from '../src/components/Press';
import { TodoRow } from '../src/components/TodoRow';
import { dayMarks, monthGrid } from '../src/logic/calendar';
import { DAYS, fromKey, formatDateLabel, phoneIs24h, resolveWeekStart, sortInBucket, today as todayOf } from '../src/logic/dates';
import { tick } from '../src/haptics';
import { useStore } from '../src/store/StoreProvider';
import { s } from '../src/strings';
import { lift, radius, space, type, useColors } from '../src/theme';

const ADD_H = 56;
const CELL_H = 44;

// Month grid with a dot on every day that has open todos (red if any is overdue).
// Tap a day to list its todos below; the add bar starts a new todo on that day.
export default function CalendarScreen() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const today = todayOf(now);
  const is24h = phoneIs24h();
  const weekStart = resolveWeekStart(data.settings.weekStart);
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState<'list' | 'time'>('list'); // the day below the grid: a list, or a timeline of the hours
  const [shown, setShown] = useState(() => ({ y: fromKey(today).getFullYear(), m: fromKey(today).getMonth() }));

  const grid = monthGrid(shown.y, shown.m, weekStart);
  const marks = dayMarks(data.todos, today);
  const thisMonth = shown.y === fromKey(today).getFullYear() && shown.m === fromKey(today).getMonth();

  // Moving to another month selects its 1st (or today, in the current month), so the list never shows a day you can't see.
  const goto = (y: number, m: number) => {
    const d = new Date(y, m, 1); // normalizes m = -1 or 12
    const next = { y: d.getFullYear(), m: d.getMonth() };
    setShown(next);
    setSelected(next.y === fromKey(today).getFullYear() && next.m === fromKey(today).getMonth() ? today : `${next.y}-${String(next.m + 1).padStart(2, '0')}-01`);
  };

  const day = data.todos.filter((t) => t.date === selected);
  const list = [...sortInBucket(day.filter((t) => !t.completed), 'today'), ...sortInBucket(day.filter((t) => t.completed), 'today')];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header
        title={s.label.calendar}
        back
        right={!thisMonth ? <IconButton icon="calendar-today" label={s.label.thisMonth} onPress={() => goto(fromKey(today).getFullYear(), fromKey(today).getMonth())} /> : undefined}
      />
      <View style={styles.nav}>
        <IconButton icon="chevron-left" label={s.label.prevMonth} onPress={() => goto(shown.y, shown.m - 1)} />
        <Text style={[type.title, { color: c.text, flex: 1, textAlign: 'center' }]} accessibilityRole="header">
          {new Date(shown.y, shown.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </Text>
        <IconButton icon="chevron-right" label={s.label.nextMonth} onPress={() => goto(shown.y, shown.m + 1)} />
      </View>

      <View style={styles.week}>
        {Array.from({ length: 7 }, (_, i) => (
          <Text key={i} style={[type.label, styles.cell, { color: c.muted, textAlign: 'center', marginHorizontal: 1 }]}>{DAYS[(weekStart + i) % 7]}</Text>
        ))}
      </View>
      {grid.map((row) => (
        <View key={row[0]} style={styles.week}>
          {row.map((k) => {
            const inMonth = fromKey(k).getMonth() === shown.m;
            const on = k === selected;
            const mark = marks.get(k);
            const fg = on ? c.onAccent : inMonth ? c.text : c.muted;
            return (
              <Press
                key={k}
                onPress={() => setSelected(k)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${formatDateLabel(k, today)}${mark ? (mark.overdue ? ', has overdue todos' : ', has todos') : ''}`}
                style={[styles.cell, styles.day, { backgroundColor: on ? c.accent : 'transparent', borderColor: k === today && !on ? c.accentText : 'transparent' }]}
              >
                <Text style={[k === today ? type.strong : type.body, { color: fg, opacity: inMonth || on ? 1 : 0.5 }]}>{fromKey(k).getDate()}</Text>
                <View style={[styles.dot, { backgroundColor: mark ? (on ? c.onAccent : mark.overdue ? c.danger : c.accentText) : 'transparent' }]} />
              </Press>
            );
          })}
        </View>
      ))}

      <View style={styles.dayHead}>
        <Text style={[type.label, { color: c.muted, flex: 1 }]}>{formatDateLabel(selected, today)}</Text>
        {(['list', 'time'] as const).map((v) => (
          <Press
            key={v}
            onPress={() => setView(v)}
            accessibilityRole="radio"
            accessibilityState={{ selected: view === v }}
            accessibilityLabel={v === 'list' ? s.label.listView : s.label.timelineView}
            style={[styles.viewBtn, { backgroundColor: view === v ? c.accent : c.surface }]}
          >
            <MaterialCommunityIcons name={v === 'list' ? 'format-list-bulleted' : 'timeline-clock-outline'} size={22} color={view === v ? c.onAccent : c.text} />
          </Press>
        ))}
      </View>
      {view === 'time' ? (
        <DayTimeline
          key={selected}
          todos={list}
          isToday={selected === today}
          now={now}
          is24h={is24h}
          today={today}
          bottomPad={insets.bottom + ADD_H + space.md * 2}
          onOpen={(t) => router.push({ pathname: '/create', params: { id: t.id } })}
          onToggle={(t) => {
            if (!t.completed) tick();
            dispatch({ type: 'toggle', id: t.id, now: Date.now() });
          }}
        />
      ) : (
      <FlatList
        data={list}
        keyExtractor={(t) => t.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + ADD_H + space.md * 2 }}
        ListEmptyComponent={<Text style={[type.caption, { color: c.muted, paddingHorizontal: space.screen }]}>{s.empty.day}</Text>}
        renderItem={({ item }) => (
          <TodoRow
            todo={item}
            today={today}
            now={now}
            is24h={is24h}
            onToggle={() => {
              if (!item.completed) tick();
              dispatch({ type: 'toggle', id: item.id, now: Date.now() });
            }}
            onOpen={() => router.push({ pathname: '/create', params: { id: item.id } })}
          />
        )}
      />
      )}

      <Press
        accessibilityRole="button"
        accessibilityLabel={s.label.addTodo}
        onPress={() => router.push({ pathname: '/create', params: { date: selected } })}
        style={[styles.add, { backgroundColor: c.surface, borderColor: c.border, bottom: insets.bottom + space.md }]}
      >
        <View style={[styles.addIcon, { backgroundColor: c.accent }]}>
          <MaterialCommunityIcons name="plus" size={26} color={c.onAccent} />
        </View>
        <Text style={[type.body, { color: c.muted }]}>{s.label.addTodo}</Text>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.screen, paddingTop: space.md, paddingBottom: space.sm },
  viewBtn: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  nav: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.screen, paddingBottom: space.sm },
  week: { flexDirection: 'row', paddingHorizontal: space.screen - space.xs },
  cell: { flex: 1 },
  day: { height: CELL_H, marginHorizontal: 1, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  add: {
    position: 'absolute',
    left: space.screen,
    right: space.screen,
    height: ADD_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: lift.high,
  },
  addIcon: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
