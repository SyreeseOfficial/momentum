import { Text, View } from 'react-native';
import { s } from '../strings';
import { radius, space, type, useColors } from '../theme';
import { Press } from './Press';

export type Filter = 'overdue' | 'flagged' | 'nodate';
const LABELS: [Filter, string][] = [['overdue', s.label.overdue], ['flagged', s.label.flagged], ['nodate', s.label.noDate]];

// Quick filters under the tabs. They combine (all must match). Outlined when off so they don't read as tabs.
// While any is on, "Clear all filters" is always visible.
export function FilterRow({ filters, onChange }: { filters: Filter[]; onChange: (f: Filter[]) => void }) {
  const c = useColors();
  const chip = { minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill, justifyContent: 'center' as const };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.screen, paddingBottom: space.xs }}>
      {LABELS.map(([id, label]) => {
        const on = filters.includes(id);
        return (
          <Press
            key={id}
            onPress={() => onChange(on ? filters.filter((f) => f !== id) : [...filters, id])}
            accessibilityRole="button"
            accessibilityLabel={`Filter: ${label}`}
            accessibilityState={{ selected: on }}
            style={[chip, on ? { backgroundColor: c.accent } : { borderWidth: 1, borderColor: c.border }]}
          >
            <Text style={[on ? type.strong : type.body, { color: on ? c.onAccent : c.muted }]}>{label}</Text>
          </Press>
        );
      })}
      {filters.length > 0 && (
        <Press onPress={() => onChange([])} accessibilityRole="button" accessibilityLabel={s.label.clearFilters} style={chip}>
          <Text style={[type.strong, { color: c.accentText }]}>{s.label.clearFilters}</Text>
        </Press>
      )}
    </View>
  );
}
