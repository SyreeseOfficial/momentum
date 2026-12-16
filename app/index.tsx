import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import PagerView from 'react-native-pager-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabStrip } from '../src/components/TabStrip';
import { openCount } from '../src/logic/openCount';
import { TodoRow } from '../src/components/TodoRow';
import { useStore } from '../src/store/StoreProvider';
import { Todo } from '../src/store/types';
import { s } from '../src/strings';
import { font, space, useColors } from '../src/theme';

type Item = { kind: 'todo'; todo: Todo } | { kind: 'group'; id: string; name: string; icon: string } | { kind: 'completed-header' };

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
    const byOrder = [...shown].sort((a, b) => b.order - a.order);
    const open = byOrder.filter((t) => !t.completed || lingering.includes(t.id));
    const done = byOrder
      .filter((t) => t.completed && !lingering.includes(t.id))
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

    const items: Item[] = [];
    if (pageId === 'all') {
      // Grouped by category; empty groups are hidden.
      const groups = [{ id: 'inbox', name: 'Inbox', icon: 'inbox' }, ...data.categories.map((x) => ({ ...x, icon: x.icon ?? 'folder-outline' }))];
      for (const g of groups) {
        const mine = open.filter((t) => t.categoryId === g.id);
        if (mine.length) items.push({ kind: 'group', ...g }, ...mine.map((todo): Item => ({ kind: 'todo', todo })));
      }
    } else open.forEach((todo) => items.push({ kind: 'todo', todo }));
    if (done.length) {
      items.push({ kind: 'completed-header' });
      if (showCompleted) done.forEach((todo) => items.push({ kind: 'todo', todo }));
    }

    const message = shown.length === 0 ? (pageId === 'all' ? s.empty.all : s.empty.page) : open.length === 0 ? s.empty.allDone : null;

    return (
      <FlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'todo' ? i.todo.id : i.kind === 'group' ? 'g-' + i.id : 'completed-header')}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          message ? <Text style={[styles.empty, { color: c.muted }]}>{message}</Text> : undefined
        }
        contentContainerStyle={{ paddingBottom: 120 }}
        renderItem={({ item }) =>
          item.kind === 'group' ? (
            <View style={styles.group}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={c.muted} />
              <Text style={{ color: c.muted, fontSize: font.small, fontWeight: '700', marginLeft: space.sm }}>{item.name}</Text>
            </View>
          ) : item.kind === 'todo' ? (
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
