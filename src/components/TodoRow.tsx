import { Press } from './Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { formatRelativeLabel, formatTimeLabel, isOverdue, isTimePassed } from '../logic/dates';
import { tick } from '../haptics';
import { linkify } from '../logic/linkify';
import { notePreview } from '../logic/text';
import { useStore } from '../store/StoreProvider';
import { s } from '../strings';
import { radius, space, type, useColors } from '../theme';
import { Todo } from '../store/types';

type Props = {
  todo: Todo;
  today: string;
  now: Date;
  is24h: boolean;
  onToggle: () => void;
  onMenu?: () => void; // hold opens the row menu; missing = no hold (the calendar list)
  onOpen: () => void;
  selecting?: boolean; // select mode: tap selects, no hold-to-delete, no edit
  selected?: boolean;
  onSelect?: () => void;
  nextUp?: boolean; // the soonest upcoming dated todo: a thin accent bar
  leaving?: boolean; // just ticked: the row folds away before it moves to Completed
};

export function TodoRow({ todo, today, now, is24h, onToggle, onMenu, onOpen, selecting, selected, onSelect, nextUp, leaving }: Props) {
  const c = useColors();
  const { data, dispatch } = useStore();
  const preview = data.settings.notesPreview ? notePreview(todo.notes) : '';
  const overdue = isOverdue(todo, today);
  const subs = todo.subtasks ?? [];
  const subsDone = subs.filter((x) => x.done).length;
  const [open, setOpen] = useState(false); // steps are folded until asked for

  // Fold-away: height and opacity run down together, then the list moves the row.
  const reduce = useReducedMotion();
  const h = useSharedValue(-1); // -1 = natural height
  const full = useSharedValue(0);
  const fold = useAnimatedStyle(() =>
    h.value < 0 ? {} : { height: h.value, opacity: full.value > 0 ? h.value / full.value : 0, overflow: 'hidden' },
  );
  useEffect(() => {
    if (leaving) {
      if (full.value <= 0) return;
      h.value = full.value;
      h.value = reduce ? 0 : withTiming(0, { duration: 200 });
    } else if (h.value >= 0) {
      h.value = reduce ? -1 : withTiming(full.value, { duration: 180 }, (done) => { if (done) h.value = -1; });
    }
  }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps

  const textColor = todo.completed ? c.muted : c.text;
  return (
    <Animated.View style={fold}>
    <View style={styles.slot} onLayout={(e) => { if (h.value < 0) full.value = e.nativeEvent.layout.height; }}>
    <View style={styles.card}>
      <View style={{ backgroundColor: selected ? c.pressed : c.surface }}>
      {nextUp && !todo.completed && <View style={[styles.nextBar, { backgroundColor: c.accent }]} />}
      <View style={styles.row}>
        {selecting ? (
          <MaterialCommunityIcons
            name={selected ? 'check-circle' : 'circle-outline'}
            size={28}
            color={selected ? c.accentText : c.muted}
          />
        ) : (
          <Press
            onPress={onToggle}
            hitSlop={8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: todo.completed }}
            accessibilityLabel={todo.completed ? 'Restore todo' : 'Complete todo'}
          >
            <CheckIcon done={todo.completed} />
          </Press>
        )}
        <Press
          onPress={selecting ? onSelect : onOpen}
          onLongPress={selecting || !onMenu ? undefined : () => { tick(); onMenu(); }}
          delayLongPress={300}
          accessibilityRole={selecting ? 'checkbox' : 'button'}
          accessibilityState={selecting ? { checked: !!selected } : undefined}
          accessibilityLabel={`${selecting ? 'Select' : 'Edit'} todo: ${todo.text}${nextUp && !todo.completed ? ', next up' : ''}`}
          style={styles.body}
        >
          <View style={styles.line}>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[type.body, styles.text, { color: textColor }, todo.completed && { textDecorationLine: 'line-through' }]}
          >
            {linkify(todo.text).map((p, i) =>
              p.href ? (
                <Text
                  key={i}
                  accessibilityRole="link"
                  onPress={() => Linking.openURL(p.href!).catch(() => {})}
                  style={{ color: todo.completed ? c.muted : c.accentText, textDecorationLine: 'underline' }}
                >
                  {p.text}
                </Text>
              ) : (
                p.text
              ),
            )}
          </Text>
          {todo.date && (
            <Text style={[type.caption, { marginLeft: space.sm }]}>
              <Text style={{ color: overdue ? c.danger : c.muted }}>{formatRelativeLabel(todo.date, today)}</Text>
              {todo.time && (
                <Text style={{ color: isTimePassed(todo, now) ? c.danger : c.muted }}>
                  {' '}
                  {formatTimeLabel(todo.time, is24h)}
                </Text>
              )}
            </Text>
          )}
          </View>
          {!!preview && (
            <Text numberOfLines={1} ellipsizeMode="tail" style={[type.caption, { color: c.muted, opacity: 0.7 }]}>
              {preview}
            </Text>
          )}
        </Press>
        {subs.length > 0 && !selecting && (
          <Press
            onPress={() => setOpen(!open)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={`${s.label.steps(subsDone, subs.length)}, ${open ? s.label.collapseSteps : s.label.expandSteps}`}
            style={styles.chip}
          >
            <Text style={[type.caption, { color: subsDone === subs.length ? c.accentText : c.muted }]}>{subsDone}/{subs.length}</Text>
            <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={c.muted} />
          </Press>
        )}
      </View>
      {open && !selecting && (
        <View style={styles.steps}>
          {subs.map((x) => (
            <Press
              key={x.id}
              onPress={() => dispatch({ type: 'toggleSubtask', id: todo.id, subId: x.id, now: Date.now() })}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: x.done }}
              accessibilityLabel={s.label.toggleStep(x.text, x.done)}
              style={styles.step}
            >
              <MaterialCommunityIcons name={x.done ? 'check-circle' : 'circle-outline'} size={22} color={x.done ? c.accentText : c.muted} />
              <Text style={[type.body, { flex: 1, color: x.done ? c.muted : c.text }, x.done && { textDecorationLine: 'line-through' }]}>{x.text}</Text>
            </Press>
          ))}
        </View>
      )}
      </View>
    </View>
    </View>
    </Animated.View>
  );
}

// Round tick: the ring fills with the accent and pops when a todo is completed.
function CheckIcon({ done }: { done: boolean }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (done && !reduce) scale.value = withSequence(withSpring(0.7, { duration: 80 }), withSpring(1, { stiffness: 400, damping: 12 }));
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={anim}>
      <MaterialCommunityIcons name={done ? 'check-circle' : 'circle-outline'} size={28} color={done ? c.accentText : c.muted} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.cozy,
    minHeight: 56,
  },
  slot: { paddingBottom: space.sm }, // the gap under a row lives inside the folding part
  card: { marginHorizontal: space.screen, borderRadius: radius.md, overflow: 'hidden' },
  body: { flex: 1, justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center' },
  nextBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
  text: { flex: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingLeft: space.sm },
  steps: { paddingLeft: space.md + 28 + space.md, paddingRight: space.md, paddingBottom: space.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
});
