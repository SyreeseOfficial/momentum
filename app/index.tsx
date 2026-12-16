import { Press } from '../src/components/Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, BackHandler, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import DraggableFlatList from 'react-native-draggable-flatlist';
import PagerView from 'react-native-pager-view';
import Reanimated, { FadeOut, LinearTransition, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../src/components/EmptyState';
import { MenuButton } from '../src/components/MenuButton';
import { TabStrip } from '../src/components/TabStrip';
import { Sheet, SheetOption } from '../src/components/Sheet';
import { addDays, Bucket, dateKey, dragGroup, groupForAllPage, groupForCategoryPage, phoneIs24h, today as todayKey } from '../src/logic/dates';
import { openCount } from '../src/logic/openCount';
import { TodoRow } from '../src/components/TodoRow';
import { useStore } from '../src/store/StoreProvider';
import { Todo } from '../src/store/types';
import { s } from '../src/strings';
import { lift, radius, space, type, useColors } from '../src/theme';

const FAB_SIZE = 56;
const FAB_CLEAR = FAB_SIZE + space.lg * 2; // list/toast clearance above the add button
const SELECT_BAR_CLEAR = 96; // one row of icon buttons

type Item =
  | { kind: 'todo'; todo: Todo; grp: string | null } // grp: who it may trade places with, null = no drag
  | { kind: 'group'; id: string; name: string; icon: string }
  | { kind: 'heading'; id: string; name: string }
  | { kind: 'note'; text: string }
  | { kind: 'completed-header' }
  | { kind: 'clear' };

export default function Main() {
  const { data, dispatch, notice, dismissNotice } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('inbox'); // app opens on Inbox
  const [showCompleted, setShowCompleted] = useState(false);
  // Todos just ticked stay in place (struck through) for 1 second, then move to Completed.
  const [lingering, setLingering] = useState<string[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [undo, setUndo] = useState<{ todos: Todo[]; msg: string } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Select mode works on the current page only.
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [sheet, setSheet] = useState<'move' | 'date' | null>(null);

  // Re-check the clock every 30s and when the app comes back, so todos change headings at midnight.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 30000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && tick());
    return () => { clearInterval(id); sub.remove(); };
  }, []);
  const today = todayKey(now);
  const is24h = useRef(phoneIs24h()).current;

  const pager = useRef<PagerView>(null);
  const pos = useRef(2); // raw pager position (includes the two loop clones)
  const dots = useRef(new Animated.Value(0)).current;
  const dotsTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => {
    Object.values(timers.current).forEach(clearTimeout);
    clearTimeout(undoTimer.current);
    clearTimeout(dotsTimer.current);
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

  const remove = (list: Todo[]) => {
    dispatch({ type: 'delete', ids: list.map((t) => t.id) });
    setUndo({ todos: list, msg: s.deleted(list.length) });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 3000);
  };

  const tabs = [{ id: 'all', name: 'All' }, { id: 'inbox', name: s.group.inbox }, ...data.categories].map((x) => ({
    id: x.id,
    name: x.name,
    count: data.settings.showTabCounts ? openCount(data.todos, x.id) : undefined,
  }));
  // If the current category was removed, fall back to Inbox.
  const current = tabs.some((x) => x.id === tab) ? tab : 'inbox';
  const idx = tabs.findIndex((x) => x.id === current);
  const n = tabs.length;
  // Loop: pager pages are [last, ...tabs, first]; we jump silently when a clone settles.
  const pages = [tabs[n - 1], ...tabs, tabs[0]];
  // Only the current page and its two neighbors render a list (loop clones included).
  const near = new Set([tabs[(idx + n - 1) % n].id, current, tabs[(idx + 1) % n].id]);

  // Back: any page other than Inbox goes to Inbox; on Inbox the app exits.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (selecting) {
          exitSelect();
          return true;
        }
        if (current === 'inbox') return false;
        select('inbox');
        return true;
      });
      return () => sub.remove();
    }, [current, n, selecting]), // eslint-disable-line react-hooks/exhaustive-deps
  );

  function exitSelect() {
    setSelecting(false);
    setSelected([]);
    setSheet(null);
  }
  // Changing page leaves select mode.
  useEffect(exitSelect, [current]);

  function select(id: string) {
    setTab(id);
    const i = tabs.findIndex((x) => x.id === id);
    if (i >= 0) pager.current?.setPage(i + 1);
  }

  const showDots = () => {
    clearTimeout(dotsTimer.current);
    dots.stopAnimation();
    dots.setValue(1);
  };
  const hideDotsSoon = () => {
    clearTimeout(dotsTimer.current);
    dotsTimer.current = setTimeout(
      () => Animated.timing(dots, { toValue: 0, duration: 300, useNativeDriver: true }).start(),
      1000,
    );
  };

  // Everything a page shows, top to bottom.
  const buildPage = (pageId: string) => {
    const shown = data.todos.filter((t) => pageId === 'all' || t.categoryId === pageId);
    const open = shown.filter((t) => !t.completed || lingering.includes(t.id));
    const done = shown
      .filter((t) => t.completed && !lingering.includes(t.id))
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

    const items: Item[] = [];
    const add = (todos: Todo[], bucket: Bucket) => {
      const canDrag = todos.length > 1;
      todos.forEach((todo) => items.push({ kind: 'todo', todo, grp: canDrag ? dragGroup(todo, bucket) : null }));
    };
    const heading = (id: string, name: string) => items.push({ kind: 'heading', id, name });
    const message = shown.length === 0 ? (pageId === 'all' ? s.empty.all : s.empty.page) : open.length === 0 ? s.empty.allDone : null;

    if (pageId === 'all') {
      // Grouped by category; empty groups are hidden.
      const groups = [{ id: 'inbox', name: s.group.inbox, icon: 'inbox' as string | null }, ...data.categories];
      for (const g of groupForAllPage(open, groups, today)) {
        items.push({ kind: 'group', id: g.category.id, name: g.category.name, icon: g.category.icon ?? (g.category.id === 'inbox' ? 'inbox' : 'folder-outline') });
        g.todos.forEach((todo) => items.push({ kind: 'todo', todo, grp: null }));
      }
    } else if (!message) {
      // A message means nothing is open: the empty state replaces the empty section headings.
      const g = groupForCategoryPage(open, pageId, today);
      if (g.important.length) {
        heading('important', s.group.important);
        add(g.important, 'important');
      }
      heading('today', s.label.today);
      add(g.today, 'today');
      if (!g.today.length && !message) items.push({ kind: 'note', text: s.empty.today });
      heading('tomorrow', s.label.tomorrow);
      add(g.tomorrow, 'tomorrow');
      heading('upcoming', s.group.upcoming);
      add(g.upcoming, 'upcoming');
      heading('nodate', s.group.noDate);
      add(g.nodate, 'nodate');
    }
    if (done.length) {
      items.push({ kind: 'completed-header' });
      if (showCompleted) {
        done.forEach((todo) => items.push({ kind: 'todo', todo, grp: null }));
        if (!selecting) items.push({ kind: 'clear' });
      }
    }
    return { items, message, done };
  };

  const clearCompleted = (pageId: string) => {
    const doneOf = (all: boolean) =>
      data.todos.filter((t) => t.completed && !lingering.includes(t.id) && (all || pageId === 'all' || t.categoryId === pageId));
    const run = (all: boolean) => {
      const ids = doneOf(all).map((t) => t.id);
      dispatch({ type: 'delete', ids });
      ToastAndroid.show(s.cleared(ids.length), ToastAndroid.SHORT);
    };
    Alert.alert(s.label.clearCompleted, undefined, [
      ...(pageId === 'all' ? [] : [{ text: s.label.clearThisPage, onPress: () => run(false) }]),
      { text: s.label.clearAllPages, onPress: () => run(true) },
      { text: s.label.cancel, style: 'cancel' as const },
    ]);
  };

  const pageIds = selecting ? buildPage(current).items.flatMap((i) => (i.kind === 'todo' ? i.todo.id : [])) : [];
  const picked = data.todos.filter((t) => selected.includes(t.id));
  const none = picked.length === 0;
  const allPicked = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const openPicked = picked.filter((t) => !t.completed).map((t) => t.id);

  const setDateOn = (date: string | null) => {
    dispatch({ type: 'patchMany', ids: selected, patch: { date } });
    exitSelect();
  };
  const dateOptions: SheetOption[] = [
    { label: s.label.today, icon: 'calendar-today', onPress: () => setDateOn(today) },
    { label: s.label.tomorrow, icon: 'calendar-arrow-right', onPress: () => setDateOn(addDays(today, 1)) },
    {
      label: s.label.pickDate,
      icon: 'calendar-month-outline',
      onPress: () => {
        setSheet(null);
        DateTimePickerAndroid.open({
          value: new Date(),
          mode: 'date',
          onChange: (e, d) => e.type === 'set' && d && setDateOn(dateKey(d)),
        });
      },
    },
    { label: s.label.clearDate, icon: 'calendar-remove-outline', onPress: () => setDateOn(null) },
  ];
  const moveOptions: SheetOption[] = [{ id: 'inbox', name: s.group.inbox, icon: 'inbox' as string | null }, ...data.categories].map((x) => ({
    label: x.name,
    icon: x.icon ?? 'folder-outline',
    onPress: () => {
      dispatch({ type: 'moveTodos', ids: selected, categoryId: x.id });
      ToastAndroid.show(s.moved(selected.length, x.name), ToastAndroid.SHORT);
      exitSelect();
    },
  }));

  const renderPage = (pageId: string) => {
    const { items, message, done } = buildPage(pageId);
    return (
      <DraggableFlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'todo' ? i.todo.id : i.kind === 'note' ? 'note' : i.kind === 'completed-header' ? 'completed-header' : i.kind === 'clear' ? 'clear' : i.kind + '-' + i.id)}
        keyboardShouldPersistTaps="handled"
        activationDistance={10}
        itemLayoutAnimation={LinearTransition.duration(200)}
        onDragEnd={({ data: next, from }) => {
          const key = items[from]?.kind === 'todo' ? (items[from] as { grp: string | null }).grp : null;
          if (!key) return;
          const ids = next.flatMap((i) => (i.kind === 'todo' && i.grp === key ? i.todo.id : []));
          dispatch({ type: 'reorder', ids });
        }}
        ListHeaderComponent={
          message ? <EmptyState icon={message === s.empty.allDone ? 'check-circle-outline' : 'inbox-outline'} message={message} /> : undefined
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + (selecting ? SELECT_BAR_CLEAR : FAB_CLEAR) }}
        renderItem={({ item, drag, isActive }) =>
          item.kind === 'group' ? (
            <View style={styles.group}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={c.muted} />
              <Text style={[type.label, { color: c.muted, marginLeft: space.sm }]}>{item.name}</Text>
            </View>
          ) : item.kind === 'heading' ? (
            <View style={styles.group}>
              <Text style={[type.label, { color: c.muted }]}>{item.name}</Text>
            </View>
          ) : item.kind === 'note' ? (
            <Text style={[styles.note, { color: c.muted }]}>{item.text}</Text>
          ) : item.kind === 'todo' ? (
            <View style={{ opacity: isActive ? 0.85 : 1 }}>
              <TodoRow
                todo={item.todo}
                today={today}
                now={now}
                is24h={is24h}
                onToggle={() => toggle(item.todo)}
                onDelete={() => remove([item.todo])}
                onOpen={() => router.push({ pathname: '/create', params: { id: item.todo.id } })}
                onDrag={!selecting && item.grp ? drag : undefined}
                selecting={selecting}
                selected={selected.includes(item.todo.id)}
                onSelect={() => setSelected((l) => (l.includes(item.todo.id) ? l.filter((i) => i !== item.todo.id) : [...l, item.todo.id]))}
              />
            </View>
          ) : item.kind === 'clear' ? (
            <Press
              onPress={() => clearCompleted(pageId)}
              accessibilityRole="button"
              style={{ padding: space.md, alignItems: 'center' }}
            >
              <Text style={[type.body, { color: c.danger }]}>{s.label.clearCompleted}</Text>
            </Press>
          ) : (
            <Press
              onPress={() => setShowCompleted((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={`Completed, ${done.length} todos`}
              style={[styles.header, { borderColor: c.border }]}
            >
              <Text style={[type.body, { color: c.muted, flex: 1 }]}>{s.completed(done.length)}</Text>
              <MaterialCommunityIcons name={showCompleted ? 'chevron-up' : 'chevron-down'} size={24} color={c.muted} />
            </Press>
          )
        }
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: selecting ? s.label.nSelected(selected.length) : s.appName,
          headerRight: () =>
            selecting ? (
              <Press onPress={exitSelect} accessibilityRole="button" accessibilityLabel={s.label.cancel} hitSlop={8}>
                <Text style={[type.body, { color: c.accentText }]}>{s.label.cancel}</Text>
              </Press>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Press onPress={() => setSelecting(true)} accessibilityRole="button" accessibilityLabel={s.label.selectTodos} hitSlop={8}>
                  <MaterialCommunityIcons name="format-list-checks" size={26} color={c.text} />
                </Press>
                <MenuButton />
              </View>
            ),
        }}
      />
      <TabStrip tabs={tabs} current={current} onSelect={select} />
      {notice && (
        <View style={[styles.notice, { backgroundColor: c.surface }]}>
          <MaterialCommunityIcons name="alert-circle-outline" size={22} color={c.danger} />
          <Text style={[type.caption, { color: c.text, flex: 1 }]}>{s.notice[notice]}</Text>
          <Press onPress={dismissNotice} accessibilityRole="button" accessibilityLabel={s.label.dismiss} hitSlop={8}>
            <Text style={[type.strong, { color: c.accentText }]}>{s.label.dismiss}</Text>
          </Press>
        </View>
      )}
      <PagerView
        // Remount when the tab list changes so page indexes stay correct.
        key={tabs.map((x) => x.id).join()}
        ref={pager}
        style={{ flex: 1 }}
        initialPage={idx + 1}
        onPageScroll={() => showDots()}
        onPageSelected={(e) => {
          const p = e.nativeEvent.position;
          pos.current = p;
          const real = p === 0 ? n - 1 : p === n + 1 ? 0 : p - 1;
          setTab(tabs[real].id);
        }}
        onPageScrollStateChanged={(e) => {
          if (e.nativeEvent.pageScrollState !== 'idle') return showDots();
          hideDotsSoon();
          if (pos.current === 0) pager.current?.setPageWithoutAnimation(n);
          else if (pos.current === n + 1) pager.current?.setPageWithoutAnimation(1);
        }}
      >
        {pages.map((p, i) => (
          <View key={i} style={{ flex: 1 }}>
            {near.has(p.id) ? renderPage(p.id) : null}
          </View>
        ))}
      </PagerView>

      <Animated.View
        pointerEvents="none"
        style={[styles.dots, { opacity: dots, bottom: insets.bottom + space.lg + (FAB_SIZE - 8) / 2 }]}
      >
        {tabs.map((x) => (
          <View key={x.id} style={[styles.dot, { backgroundColor: x.id === current ? c.accent : c.muted, opacity: x.id === current ? 1 : 0.35 }]} />
        ))}
      </Animated.View>

      {undo && (
        <Reanimated.View entering={SlideInDown.duration(200)} exiting={FadeOut.duration(150)} style={[styles.snack, { bottom: insets.bottom + FAB_CLEAR, backgroundColor: c.text }]}>
          <Text style={[type.body, { color: c.bg, flex: 1 }]}>{undo.msg}</Text>
          <Press
            accessibilityRole="button"
            accessibilityLabel={s.label.undo}
            onPress={() => {
              dispatch({ type: 'restore', todos: undo.todos });
              clearTimeout(undoTimer.current);
              setUndo(null);
            }}
          >
            <Text style={[type.strong, { color: c.bg }]}>{s.label.undo.toUpperCase()}</Text>
          </Press>
        </Reanimated.View>
      )}

      {sheet && (
        <Sheet
          title={sheet === 'move' ? s.label.moveToCategory : s.label.setDate}
          options={sheet === 'move' ? moveOptions : dateOptions}
          onClose={() => setSheet(null)}
        />
      )}

      {selecting && (
        <View style={[styles.bar, { backgroundColor: c.bg, borderColor: c.border, paddingBottom: insets.bottom + space.sm }]}>
          <BarButton icon="select-all" label={allPicked ? s.bar.none : s.bar.all} a11y={allPicked ? s.label.deselectAll : s.label.selectAll} onPress={() => setSelected(allPicked ? [] : pageIds)} disabled={!pageIds.length} />
          <BarButton
            icon="trash-can-outline"
            label={s.bar.delete}
            a11y={s.label.deleteN(picked.length)}
            disabled={none}
            onPress={() => {
              remove(picked);
              exitSelect();
            }}
          />
          <BarButton icon="folder-move-outline" label={s.bar.move} a11y={s.label.moveToCategory} disabled={none} onPress={() => setSheet('move')} />
          <BarButton
            icon="check-all"
            label={s.bar.done}
            a11y={s.label.markComplete(openPicked.length)}
            disabled={!openPicked.length}
            onPress={() => {
              dispatch({ type: 'completeMany', ids: openPicked, now: Date.now() });
              exitSelect();
            }}
          />
          <BarButton icon="calendar-month-outline" label={s.bar.date} a11y={s.label.setDate} disabled={none} onPress={() => setSheet('date')} />
          <BarButton
            icon="flag-outline"
            label={s.bar.flag}
            a11y={s.label.toggleImportant}
            disabled={none}
            onPress={() => {
              dispatch({ type: 'patchMany', ids: selected, patch: { important: picked.some((t) => !t.important) } });
              exitSelect();
            }}
          />
        </View>
      )}

      {!selecting && <Press
        accessibilityRole="button"
        accessibilityLabel={s.label.addTodo}
        onPress={() => router.push('/create')}
        style={[styles.fab, { backgroundColor: c.accent, bottom: insets.bottom + space.lg }]}
      >
        <MaterialCommunityIcons name="plus" size={30} color={c.onAccent} />
      </Press>}
    </View>
  );
}

function BarButton({ icon, label, a11y, disabled, onPress }: { icon: string; label: string; a11y: string; disabled?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !!disabled }}
      style={[styles.barBtn, { opacity: disabled ? 0.4 : 1 }]}
    >
      <MaterialCommunityIcons name={icon as any} size={24} color={c.text} />
      <Text style={[type.caption, { color: c.text }]}>{label}</Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingTop: space.sm, paddingHorizontal: space.sm, borderTopWidth: StyleSheet.hairlineWidth, elevation: lift.high },
  barBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56, gap: 2, borderRadius: radius.md },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.screen, paddingVertical: space.cozy },
  dots: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  group: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.screen, paddingTop: space.lg, paddingBottom: space.sm },
  note: { ...type.caption, paddingHorizontal: space.screen, paddingVertical: space.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: space.screen,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  fab: {
    position: 'absolute',
    right: space.screen,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: lift.high,
  },
  snack: {
    position: 'absolute',
    left: space.screen,
    right: space.screen,
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.md,
    elevation: lift.high,
  },
});
