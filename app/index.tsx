import { Press } from '../src/components/Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, BackHandler, RefreshControl, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import DraggableFlatList from 'react-native-draggable-flatlist';
import PagerView from 'react-native-pager-view';
import { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '../src/components/EmptyState';
import { Filter, FilterRow } from '../src/components/FilterRow';
import { Header, IconButton } from '../src/components/Header';
import { TabStrip } from '../src/components/TabStrip';
import { Sheet, SheetOption } from '../src/components/Sheet';
import { addDays, Bucket, dateKey, dragGroup, groupForAllPage, groupForCategoryPage, isOverdue, phoneIs24h, today as todayKey } from '../src/logic/dates';
import { newId } from '../src/logic/newId';
import { nextUp } from '../src/logic/nextUp';
import { openCount } from '../src/logic/openCount';
import { streak } from '../src/logic/stats';
import { tick } from '../src/haptics';
import { useUndo } from '../src/components/UndoHost';
import { TodoRow } from '../src/components/TodoRow';
import { duplicateTodo } from '../src/store/reducer';
import { useStore } from '../src/store/StoreProvider';
import { Todo } from '../src/store/types';
import { s } from '../src/strings';
import { lift, radius, space, type, useColors } from '../src/theme';

const ADD_H = 56; // height of the docked add bar
const FAB_CLEAR = ADD_H + space.md * 2; // list/toast clearance above the add bar
const SELECT_BAR_CLEAR = 104; // one row of icon buttons

type Item =
  | { kind: 'todo'; todo: Todo; grp: string | null } // grp: who it may trade places with, null = no drag
  | { kind: 'group'; id: string; name: string; icon: string }
  | { kind: 'heading'; id: string; name: string; n: number; folded: boolean }
  | { kind: 'note'; text: string; clear?: boolean } // clear: today is done, shown with a tick
  | { kind: 'completed-header' }
  | { kind: 'clear' };

export default function Main() {
  const { data, dispatch, notice, dismissNotice } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('inbox'); // app opens on Inbox
  const [filters, setFilters] = useState<Filter[]>([]); // not saved: filters are a quick look, not a mode
  const filtering = filters.length > 0;
  const { collapsed } = data.settings;
  const showCompleted = !collapsed.includes('done');
  // Fold or open a list section; remembered across launches.
  const fold = (id: string) =>
    dispatch({ type: 'setSettings', patch: { collapsed: collapsed.includes(id) ? collapsed.filter((x) => x !== id) : [...collapsed, id] } });
  // Todos just ticked stay in place (struck through) for 1 second, then move to Completed.
  const [lingering, setLingering] = useState<string[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [leaving, setLeaving] = useState<string[]>([]); // the last 220ms of lingering: the row folds away
  const showUndo = useUndo();
  // Select mode works on the current page only.
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [sheet, setSheet] = useState<'move' | 'date' | null>(null);
  const [row, setRow] = useState<{ todo: Todo; step: 'menu' | 'move' | 'date' } | null>(null); // hold a row: its menu
  const [refreshing, setRefreshing] = useState(false);
  const lists = useRef<Record<string, { scrollToOffset: (p: { offset: number; animated?: boolean }) => void } | null>>({});

  // Re-check the clock every 30s and when the app comes back, so todos change headings at midnight.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 30000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && tick());
    return () => { clearInterval(id); sub.remove(); };
  }, []);
  const today = todayKey(now);
  const upId = nextUp(data.todos, now);
  // Pull down: re-read the clock, so sections and the midnight rollover catch up right away.
  const refresh = () => {
    setRefreshing(true);
    setNow(new Date());
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => setRefreshing(false), 600);
  };
  const doneToday = data.log[today] ?? 0;
  const is24h = phoneIs24h(); // re-read on every tick, so flipping the phone's clock setting shows up

  const pager = useRef<PagerView>(null);
  const pos = useRef(2); // raw pager position (includes the two loop clones)
  const dots = useRef(new Animated.Value(0)).current;
  const dotsTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => {
    Object.values(timers.current).forEach(clearTimeout);
    clearTimeout(refreshTimer.current);
    clearTimeout(dotsTimer.current);
  }, []);

  // Ticked todos stay put (struck through) for 1s, fold away over the last 220ms, then move to Completed.
  const toggle = (t: Todo) => {
    clearTimeout(timers.current[t.id]);
    clearTimeout(timers.current[t.id + ':fold']);
    dispatch({ type: 'toggle', id: t.id, now: Date.now() });
    const drop = (l: string[]) => l.filter((x) => x !== t.id);
    if (!t.completed) {
      tick();
      setLingering((l) => [...l, t.id]);
      timers.current[t.id + ':fold'] = setTimeout(() => setLeaving((l) => [...l, t.id]), 780);
      timers.current[t.id] = setTimeout(() => {
        setLingering(drop);
        setLeaving(drop);
      }, 1000);
    } else {
      setLingering(drop);
      setLeaving(drop);
    }
  };

  // Deleting sends todos to the Trash; Undo takes them straight back.
  const trashTodos = (ids: string[], msg: string) => {
    dispatch({ type: 'delete', ids, now: Date.now() });
    showUndo(msg, () => dispatch({ type: 'restore', ids }));
  };
  const remove = (list: Todo[]) => trashTodos(list.map((t) => t.id), s.deleted(list.length));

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
    setRow(null);
  }
  // Changing page leaves select mode.
  useEffect(exitSelect, [current, filters]);

  function select(id: string) {
    if (id === current) return void lists.current[id]?.scrollToOffset({ offset: 0, animated: true }); // tapping the open tab: back to the top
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
    const openAll = shown.filter((t) => !t.completed || lingering.includes(t.id));
    const open = filtering
      ? openAll.filter(
          (t) =>
            (!filters.includes('overdue') || isOverdue(t, today)) &&
            (!filters.includes('flagged') || t.important) &&
            (!filters.includes('nodate') || !t.date),
        )
      : openAll;
    const done = shown
      .filter((t) => t.completed && !lingering.includes(t.id))
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

    const items: Item[] = [];
    const add = (todos: Todo[], bucket: Bucket) => {
      const canDrag = todos.length > 1 && !filtering; // a filtered list is a partial view: no reordering
      todos.forEach((todo) => items.push({ kind: 'todo', todo, grp: canDrag ? dragGroup(todo, bucket) : null }));
    };
    // While filtering, folds are ignored (a match must never hide) and empty sections drop out.
    const folded = (id: string) => !filtering && collapsed.includes(id);
    const heading = (id: string, name: string, n: number) => {
      if (!filtering || n > 0) items.push({ kind: 'heading', id, name, n, folded: folded(id) });
    };
    const message =
      shown.length === 0 ? (pageId === 'all' ? s.empty.all : pageId === 'inbox' ? s.empty.page : s.empty.category(data.categories.find((x) => x.id === pageId)?.name ?? ''))
      : openAll.length === 0 ? s.empty.allDone
      : open.length === 0 ? s.empty.filtered
      : null;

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
      const section = (id: string, name: string, list: Todo[], bucket: Bucket) => {
        if (id === 'important' && !list.length) return; // hidden when empty
        heading(id, name, list.length);
        if (folded(id)) return;
        add(list, bucket);
        if (id === 'today' && !list.length && !filtering) {
          items.push(doneToday > 0 ? { kind: 'note', text: s.empty.todayClear(doneToday), clear: true } : { kind: 'note', text: s.empty.today });
        }
      };
      section('important', s.group.important, g.important, 'important');
      section('today', s.label.today, g.today, 'today');
      section('tomorrow', s.label.tomorrow, g.tomorrow, 'tomorrow');
      section('upcoming', s.group.upcoming, g.upcoming, 'upcoming');
      section('nodate', s.group.noDate, g.nodate, 'nodate');
    }
    if (done.length && !filtering) {
      items.push({ kind: 'completed-header' });
      if (showCompleted) {
        done.forEach((todo) => items.push({ kind: 'todo', todo, grp: null }));
        if (!selecting) items.push({ kind: 'clear' });
      }
    }
    return { items, message, done, empty: shown.length === 0 };
  };

  const clearCompleted = (pageId: string) => {
    const doneOf = (all: boolean) =>
      data.todos.filter((t) => t.completed && !lingering.includes(t.id) && (all || pageId === 'all' || t.categoryId === pageId));
    const run = (all: boolean) => {
      const ids = doneOf(all).map((t) => t.id);
      trashTodos(ids, s.cleared(ids.length));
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

  // Select mode acts on the ticked rows, the hold menu on its one row. Both end by closing everything.
  const ids = row ? [row.todo.id] : selected;
  const setDateOn = (date: string | null) => {
    dispatch({ type: 'patchMany', ids, patch: { date }, now: Date.now() });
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
        setRow(null);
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
      dispatch({ type: 'moveTodos', ids, categoryId: x.id, now: Date.now() });
      ToastAndroid.show(s.moved(ids.length, x.name), ToastAndroid.SHORT);
      exitSelect();
    },
  }));
  const menuOptions: SheetOption[] = row
    ? [
        {
          label: s.label.duplicate,
          icon: 'content-copy',
          onPress: () => {
            dispatch({ type: 'add', todos: [duplicateTodo(row.todo, Date.now(), newId(), newId)] });
            ToastAndroid.show(s.label.duplicated, ToastAndroid.SHORT);
            setRow(null);
          },
        },
        { label: s.bar.move, icon: 'folder-move-outline', onPress: () => setRow({ ...row, step: 'move' }) },
        {
          label: row.todo.important ? s.label.unflag : s.label.flag,
          icon: row.todo.important ? 'flag-remove-outline' : 'flag-outline',
          onPress: () => {
            dispatch({ type: 'update', id: row.todo.id, patch: { important: !row.todo.important }, now: Date.now() });
            setRow(null);
          },
        },
        { label: s.bar.date, icon: 'calendar-month-outline', onPress: () => setRow({ ...row, step: 'date' }) },
        { label: s.label.deleteTodo, icon: 'trash-can-outline', hold: true, onPress: () => { remove([row.todo]); setRow(null); } },
      ]
    : [];
  const sheetMode = row ? row.step : sheet;

  const renderPage = (pageId: string) => {
    const { items, message, done, empty } = buildPage(pageId);
    const cat = data.categories.find((x) => x.id === pageId);
    return (
      <DraggableFlatList
        ref={(r) => { lists.current[pageId] = r; }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[c.accent]} progressBackgroundColor={c.surface} />}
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
          message ? (
            <EmptyState
              done={message === s.empty.allDone}
              icon={message === s.empty.allDone ? 'check-circle' : message === s.empty.filtered ? 'filter-off-outline' : cat ? (cat.icon ?? 'folder-outline') : 'inbox-outline'}
              message={message}
              action={
                empty
                  ? { label: cat ? s.label.addTo(cat.name) : s.label.addTodo, onPress: () => router.push(cat ? { pathname: '/create', params: { cat: cat.id } } : '/create') }
                  : undefined
              }
            />
          ) : undefined
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + (selecting ? SELECT_BAR_CLEAR : FAB_CLEAR) }}
        renderItem={({ item, drag, isActive }) =>
          item.kind === 'group' ? (
            <View style={styles.group}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={c.muted} />
              <Text style={[type.label, { color: c.muted, marginLeft: space.sm }]}>{item.name}</Text>
            </View>
          ) : item.kind === 'heading' ? (
            <Press
              onPress={() => fold(item.id)}
              disabled={filtering}
              accessibilityRole="button"
              accessibilityLabel={s.label.section(item.name, item.n, item.folded)}
              accessibilityState={{ expanded: !item.folded }}
              style={styles.section}
            >
              <Text style={[type.label, { color: c.muted }]}>{item.name}</Text>
              {item.n > 0 && <Text style={[type.label, { color: c.accentText, marginLeft: space.sm }]}>{item.n}</Text>}
              <View style={{ flex: 1 }} />
              {!filtering && <MaterialCommunityIcons name={item.folded ? 'chevron-right' : 'chevron-down'} size={22} color={c.muted} />}
            </Press>
          ) : item.kind === 'note' ? (
            <View style={styles.noteRow}>
              {item.clear && <MaterialCommunityIcons name="check-circle" size={18} color={c.accentText} />}
              <Text style={[type.caption, { color: c.muted, flex: 1 }]}>{item.text}</Text>
            </View>
          ) : item.kind === 'todo' ? (
            <View style={{ opacity: isActive ? 0.85 : 1 }}>
              <TodoRow
                todo={item.todo}
                today={today}
                now={now}
                is24h={is24h}
                leaving={leaving.includes(item.todo.id)}
                onToggle={() => toggle(item.todo)}
                nextUp={item.todo.id === upId}
                onMenu={() => setRow({ todo: item.todo, step: 'menu' })}
                onOpen={() => router.push({ pathname: '/create', params: { id: item.todo.id } })}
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
              onPress={() => fold('done')}
              accessibilityRole="button"
              accessibilityLabel={`Completed, ${done.length} todos`}
              style={[styles.header, { backgroundColor: c.surface }]}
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
      <Header
        title={selecting ? s.label.nSelected(selected.length) : tabs[idx].name}
        subtitle={selecting ? undefined : s.subtitle(openCount(data.todos, current), doneToday, streak(data.log, today))}
        right={
          selecting ? (
            <Press onPress={exitSelect} accessibilityRole="button" accessibilityLabel={s.label.cancel} hitSlop={8}>
              <Text style={[type.strong, { color: c.accentText }]}>{s.label.cancel}</Text>
            </Press>
          ) : (
            <IconButton icon="format-list-checks" label={s.label.selectTodos} onPress={() => setSelecting(true)} />
          )
        }
      />
      <TabStrip tabs={tabs} current={current} onSelect={select} />
      <FilterRow filters={filters} onChange={setFilters} />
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
        style={[styles.dots, { opacity: dots, bottom: insets.bottom + space.md + ADD_H + space.sm }]}
      >
        {tabs.map((x) => (
          <View key={x.id} style={[styles.dot, { backgroundColor: x.id === current ? c.accent : c.muted, opacity: x.id === current ? 1 : 0.35 }]} />
        ))}
      </Animated.View>

      {sheetMode && (
        <Sheet
          title={sheetMode === 'move' ? s.label.moveToCategory : sheetMode === 'date' ? s.label.setDate : s.label.todoOptions}
          options={sheetMode === 'move' ? moveOptions : sheetMode === 'date' ? dateOptions : menuOptions}
          onClose={() => (row ? setRow(null) : setSheet(null))}
        />
      )}

      {selecting && (
        <View style={[styles.bar, { backgroundColor: c.surface, bottom: insets.bottom + space.sm }]}>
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
              dispatch({ type: 'patchMany', ids: selected, patch: { important: picked.some((t) => !t.important) }, now: Date.now() });
              exitSelect();
            }}
          />
        </View>
      )}

      {!selecting && (
        <Press
          accessibilityRole="button"
          accessibilityLabel={s.label.addTodo}
          onPress={() => router.push('/create')}
          style={[styles.add, { backgroundColor: c.surface, borderColor: c.border, bottom: insets.bottom + space.md }]}
        >
          <View style={[styles.addIcon, { backgroundColor: c.accent }]}>
            <MaterialCommunityIcons name="plus" size={26} color={c.onAccent} />
          </View>
          <Text style={[type.body, { color: c.muted }]}>{s.label.addTodo}</Text>
        </Press>
      )}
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
  bar: { position: 'absolute', left: space.sm, right: space.sm, flexDirection: 'row', padding: space.sm, borderRadius: radius.lg, elevation: lift.high },
  barBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56, gap: 2, borderRadius: radius.md },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.screen, paddingVertical: space.cozy },
  dots: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  group: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.screen, paddingTop: space.lg, paddingBottom: space.sm },
  section: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.screen, paddingTop: space.sm },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.screen, paddingVertical: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 52, marginHorizontal: space.screen, marginTop: space.sm, paddingHorizontal: space.md, borderRadius: radius.md, },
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
