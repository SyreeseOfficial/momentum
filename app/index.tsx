import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import DraggableFlatList from 'react-native-draggable-flatlist';
import PagerView from 'react-native-pager-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabStrip } from '../src/components/TabStrip';
import { Bucket, dragGroup, groupForAllPage, groupForCategoryPage, phoneIs24h, today as todayKey } from '../src/logic/dates';
import { openCount } from '../src/logic/openCount';
import { TodoRow } from '../src/components/TodoRow';
import { useStore } from '../src/store/StoreProvider';
import { Todo } from '../src/store/types';
import { s } from '../src/strings';
import { font, space, useColors } from '../src/theme';

type Item =
  | { kind: 'todo'; todo: Todo; grp: string | null } // grp: who it may trade places with, null = no drag
  | { kind: 'group'; id: string; name: string; icon: string }
  | { kind: 'heading'; id: string; name: string }
  | { kind: 'note'; text: string }
  | { kind: 'completed-header' };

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
  const idx = tabs.findIndex((x) => x.id === current);
  const n = tabs.length;
  // Loop: pager pages are [last, ...tabs, first]; we jump silently when a clone settles.
  const pages = [tabs[n - 1], ...tabs, tabs[0]];

  // Back: any page other than Inbox goes to Inbox; on Inbox the app exits.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (current === 'inbox') return false;
        select('inbox');
        return true;
      });
      return () => sub.remove();
    }, [current, n]), // eslint-disable-line react-hooks/exhaustive-deps
  );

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

  const renderPage = (pageId: string) => {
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
      const groups = [{ id: 'inbox', name: 'Inbox', icon: 'inbox' as string | null }, ...data.categories];
      for (const g of groupForAllPage(open, groups, today)) {
        items.push({ kind: 'group', id: g.category.id, name: g.category.name, icon: g.category.icon ?? (g.category.id === 'inbox' ? 'inbox' : 'folder-outline') });
        g.todos.forEach((todo) => items.push({ kind: 'todo', todo, grp: null }));
      }
    } else {
      const g = groupForCategoryPage(open, pageId, today);
      if (g.important.length) {
        heading('important', 'Important');
        add(g.important, 'important');
      }
      heading('today', 'Today');
      add(g.today, 'today');
      if (!g.today.length && !message) items.push({ kind: 'note', text: s.empty.today });
      heading('tomorrow', 'Tomorrow');
      add(g.tomorrow, 'tomorrow');
      heading('upcoming', 'Upcoming');
      add(g.upcoming, 'upcoming');
      heading('nodate', 'No date');
      add(g.nodate, 'nodate');
    }
    if (done.length) {
      items.push({ kind: 'completed-header' });
      if (showCompleted) done.forEach((todo) => items.push({ kind: 'todo', todo, grp: null }));
    }

    return (
      <DraggableFlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'todo' ? i.todo.id : i.kind === 'note' ? 'note' : i.kind === 'completed-header' ? 'completed-header' : i.kind + '-' + i.id)}
        keyboardShouldPersistTaps="handled"
        activationDistance={10}
        onDragEnd={({ data: next, from }) => {
          const key = items[from]?.kind === 'todo' ? (items[from] as { grp: string | null }).grp : null;
          if (!key) return;
          const ids = next.flatMap((i) => (i.kind === 'todo' && i.grp === key ? i.todo.id : []));
          dispatch({ type: 'reorder', ids });
        }}
        ListHeaderComponent={
          message ? <Text style={[styles.empty, { color: c.muted }]}>{message}</Text> : undefined
        }
        contentContainerStyle={{ paddingBottom: 120 }}
        renderItem={({ item, drag, isActive }) =>
          item.kind === 'group' ? (
            <View style={styles.group}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={c.muted} />
              <Text style={{ color: c.muted, fontSize: font.small, fontWeight: '700', marginLeft: space.sm }}>{item.name}</Text>
            </View>
          ) : item.kind === 'heading' ? (
            <View style={styles.group}>
              <Text style={{ color: c.muted, fontSize: font.small, fontWeight: '700' }}>{item.name}</Text>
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
                onDelete={() => remove(item.todo)}
                onOpen={() => router.push({ pathname: '/create', params: { id: item.todo.id } })}
                onDrag={item.grp ? drag : undefined}
              />
            </View>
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
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TabStrip tabs={tabs} current={current} onSelect={select} />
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
            {renderPage(p.id)}
          </View>
        ))}
      </PagerView>

      <Animated.View
        pointerEvents="none"
        style={[styles.dots, { opacity: dots, bottom: insets.bottom + 150 }]}
      >
        {tabs.map((x) => (
          <View key={x.id} style={[styles.dot, { backgroundColor: x.id === current ? c.accent : c.border }]} />
        ))}
      </Animated.View>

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
  dots: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  group: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: space.xs },
  note: { paddingHorizontal: space.md, paddingVertical: space.sm, fontSize: font.small },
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
