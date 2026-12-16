import { Press } from './Press';
import { useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { radius, space, type, useColors } from '../theme';

export type Tab = { id: string; name: string; count?: number };

// Scrolling tab strip. Only scrolls itself, never changes the page by swiping.
export function TabStrip({ tabs, current, onSelect }: { tabs: Tab[]; current: string; onSelect: (id: string) => void }) {
  const c = useColors();
  const scroll = useRef<ScrollViewInstance>(null);
  const box = useRef({ width: 0 });
  const pos = useRef<Record<string, { x: number; w: number }>>({});

  // Keep the current tab centered when possible.
  const reveal = (id: string) => {
    const p = pos.current[id];
    if (p) scroll.current?.scrollTo({ x: Math.max(0, p.x + p.w / 2 - box.current.width / 2), animated: true });
  };

  return (
    <View>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(e) => (box.current.width = e.nativeEvent.layout.width)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.row}
      >
        {tabs.map((t) => {
          const on = t.id === current;
          return (
            <Press
              key={t.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onLayout={(e) => {
                pos.current[t.id] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width };
                if (on) reveal(t.id);
              }}
              onPress={() => {
                onSelect(t.id);
                reveal(t.id);
              }}
              style={[styles.tab, { backgroundColor: on ? c.accent : c.surface }]}
            >
              <Text style={[on ? type.strong : type.body, { color: on ? c.onAccent : c.muted }]}>
                {t.name}
                {t.count !== undefined && <Text style={[type.caption, { opacity: 0.7 }]}>{`  ${t.count}`}</Text>}
              </Text>
            </Press>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: space.screen, gap: space.sm, paddingBottom: space.sm },
  tab: { paddingHorizontal: space.md, borderRadius: radius.pill, minHeight: 40, justifyContent: 'center' },
});
