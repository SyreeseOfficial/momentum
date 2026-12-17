import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { formatTimeLabel, isTimePassed } from '../logic/dates';
import { BLOCK_MIN, layoutBlocks, minutesOf } from '../logic/timeBlocks';
import { Todo } from '../store/types';
import { s } from '../strings';
import { radius, space, type, useColors } from '../theme';
import { Press } from './Press';
import { TodoRow } from './TodoRow';

const HOUR_H = 64;
const GUTTER = 48;
const BLOCK_H = (BLOCK_MIN / 60) * HOUR_H - 2; // 2px of air between blocks that touch

const hourLabel = (h: number, is24h: boolean) => (is24h ? String(h).padStart(2, '0') : `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`);

// One day as a vertical timeline: todos with a time sit at that time (overlapping ones share the width),
// todos without a time are listed on top. Opens scrolled to the first todo, or to now.
export function DayTimeline({ todos, isToday, now, is24h, today, bottomPad, onOpen, onToggle }: {
  todos: Todo[];
  isToday: boolean;
  now: Date;
  is24h: boolean;
  today: string;
  bottomPad: number;
  onOpen: (t: Todo) => void;
  onToggle: (t: Todo) => void;
}) {
  const c = useColors();
  const scroll = useRef<ScrollViewInstance>(null);
  const scrolled = useRef(false);
  const timed = todos.filter((t) => t.time);
  const untimed = todos.filter((t) => !t.time);
  const blocks = layoutBlocks(timed.map((t) => ({ id: t.id, start: minutesOf(t.time!) })));
  const byId = new Map(timed.map((t) => [t.id, t]));

  // Parent re-keys this per day, so the first layout is the only scroll.
  const toStart = (gridY: number) => {
    if (scrolled.current) return;
    scrolled.current = true;
    const first = blocks.length ? Math.min(...blocks.map((b) => b.start)) : isToday ? now.getHours() * 60 + now.getMinutes() : 8 * 60;
    const y = gridY + Math.max(0, (first / 60 - 1) * HOUR_H);
    requestAnimationFrame(() => scroll.current?.scrollTo({ y, animated: false })); // after the content has its size
  };

  return (
    <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: bottomPad }}>
      {todos.length === 0 && <Text style={[type.caption, { color: c.muted, paddingHorizontal: space.screen, paddingBottom: space.sm }]}>{s.empty.day}</Text>}
      {untimed.length > 0 && (
        <View>
          <Text style={[type.label, { color: c.muted, paddingHorizontal: space.screen, paddingBottom: space.sm }]}>{s.label.noTime}</Text>
          {untimed.map((t) => (
            <TodoRow key={t.id} todo={t} today={today} now={now} is24h={is24h} onToggle={() => onToggle(t)} onOpen={() => onOpen(t)} />
          ))}
        </View>
      )}
      <View style={{ height: 24 * HOUR_H + space.md, marginTop: space.sm }} onLayout={(e) => toStart(e.nativeEvent.layout.y)}>
        {Array.from({ length: 24 }, (_, h) => (
          <View key={h} importantForAccessibility="no-hide-descendants" style={[styles.hour, { top: h * HOUR_H }]}>
            <Text style={[type.caption, styles.hourText, { color: c.muted }]}>{hourLabel(h, is24h)}</Text>
            <View style={[styles.line, { backgroundColor: c.border }]} />
          </View>
        ))}
        <View style={styles.lane}>
          {blocks.map((b) => {
            const t = byId.get(b.id)!;
            const roomy = b.cols === 1;
            return (
              <View
                key={b.id}
                style={[styles.block, { top: (b.start / 60) * HOUR_H, left: `${(b.col / b.cols) * 100}%`, width: `${100 / b.cols}%` }]}
              >
                <View style={[styles.card, { backgroundColor: c.surface, borderLeftColor: t.completed ? c.border : c.accent }]}>
                  {roomy && (
                    <Press
                      onPress={() => onToggle(t)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: t.completed }}
                      accessibilityLabel={t.completed ? 'Restore todo' : 'Complete todo'}
                      style={styles.check}
                    >
                      <MaterialCommunityIcons name={t.completed ? 'check-circle' : 'circle-outline'} size={24} color={t.completed ? c.accentText : c.muted} />
                    </Press>
                  )}
                  <Press
                    onPress={() => onOpen(t)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit todo: ${t.text}, ${formatTimeLabel(t.time!, is24h)}`}
                    style={[styles.text, !roomy && { paddingLeft: space.sm }]}
                  >
                    <Text numberOfLines={1} style={[type.body, { color: t.completed ? c.muted : c.text }, t.completed && { textDecorationLine: 'line-through' }]}>{t.text}</Text>
                    <Text numberOfLines={1} style={[type.caption, { color: isTimePassed(t, now) ? c.danger : c.muted }]}>{formatTimeLabel(t.time!, is24h)}</Text>
                  </Press>
                </View>
              </View>
            );
          })}
        </View>
        {isToday && (
          <View pointerEvents="none" style={[styles.now, { top: ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR_H }]}>
            <View style={[styles.nowDot, { backgroundColor: c.danger }]} />
            <View style={[styles.line, { backgroundColor: c.danger }]} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hour: { position: 'absolute', left: 0, right: 0, height: HOUR_H, flexDirection: 'row', alignItems: 'flex-start' },
  hourText: { width: GUTTER, paddingLeft: space.screen, marginTop: -9 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, marginRight: space.screen },
  lane: { position: 'absolute', top: 0, bottom: 0, left: GUTTER + space.sm, right: space.screen },
  block: { position: 'absolute', height: BLOCK_H, paddingRight: 2 },
  card: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: radius.sm, borderLeftWidth: 3, overflow: 'hidden' },
  check: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, justifyContent: 'center', paddingRight: space.sm },
  now: { position: 'absolute', left: GUTTER - 3, right: space.screen, flexDirection: 'row', alignItems: 'center', marginTop: -3 },
  nowDot: { width: 6, height: 6, borderRadius: 3 },
});
