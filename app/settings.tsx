import { Press } from '../src/components/Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { ScrollView, Switch, Text, useColorScheme, View } from 'react-native';
import { Header } from '../src/components/Header';
import { formatTimeLabel, phoneIs24h } from '../src/logic/dates';
import { useStore } from '../src/store/StoreProvider';
import { ACCENT_NAMES, Settings, WeekStart } from '../src/store/types';
import { s } from '../src/strings';
import { ACCENTS, radius, space, type, useColors } from '../src/theme';

export default function SettingsScreen() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const set = (patch: Partial<Settings>) => dispatch({ type: 'setSettings', patch });
  const { theme, accent, showTabCounts, autoDeleteDays, weekStart, timePresets } = data.settings;
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';

  const Option = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <Press
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space.md }}
    >
      <MaterialCommunityIcons name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={on ? c.accentText : c.muted} />
      <Text style={[type.body, { color: c.text }]}>{label}</Text>
    </Press>
  );
  const Segmented = <T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) => (
    <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: radius.md, padding: space.xs, marginTop: space.sm }}>
      {options.map((o) => (
        <Press
          key={String(o.value)}
          onPress={() => onChange(o.value)}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === o.value }}
          style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: value === o.value ? c.bg : 'transparent' }}
        >
          <Text style={[value === o.value ? type.strong : type.body, { color: value === o.value ? c.text : c.muted }]}>{o.label}</Text>
        </Press>
      ))}
    </View>
  );
  const is24h = phoneIs24h();
  const editTime = (key: keyof typeof timePresets) => {
    const [h, m] = timePresets[key].split(':').map(Number);
    DateTimePickerAndroid.open({
      value: new Date(2000, 0, 1, h, m),
      mode: 'time',
      is24Hour: is24h,
      onChange: (e, d) => {
        if (e.type === 'set' && d) set({ timePresets: { ...timePresets, [key]: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` } });
      },
    });
  };
  const Head = ({ children }: { children: string }) => (
    <Text style={[type.label, { color: c.muted, marginTop: space.xl, marginBottom: space.xs }]}>{children}</Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
    <Header title={s.label.settings} back />
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.xl }}>

      <Head>{s.settings.theme}</Head>
      <Segmented
        value={theme}
        options={(['light', 'dark', 'system'] as const).map((t) => ({ value: t, label: s.settings.themes[t] }))}
        onChange={(t) => set({ theme: t })}
      />

      <Head>{s.settings.accent}</Head>
      <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.sm }}>
        {ACCENT_NAMES.map((n) => (
          <Press
            key={n}
            onPress={() => set({ accent: n })}
            accessibilityRole="radio"
            accessibilityState={{ selected: accent === n }}
            accessibilityLabel={s.settings.accents[n]}
            style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: ACCENTS[n][scheme].accent, alignItems: 'center', justifyContent: 'center' }}
          >
            {accent === n && <MaterialCommunityIcons name="check" size={24} color={ACCENTS[n][scheme].onAccent} />}
          </Press>
        ))}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, marginTop: space.xl, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: c.surface }}>
        <Text style={[type.body, { color: c.text, flex: 1 }]}>{s.settings.counts}</Text>
        <Switch
          value={showTabCounts}
          onValueChange={(v) => set({ showTabCounts: v })}
          accessibilityLabel={s.settings.counts}
          trackColor={{ true: c.accent, false: c.border }}
          thumbColor={showTabCounts ? c.accentText : c.muted}
        />
      </View>

      <Head>{s.settings.weekStart}</Head>
      <Segmented
        value={weekStart}
        options={([ 'system', 0, 1, 6 ] as WeekStart[]).map((w) => ({ value: w, label: s.settings.weekStarts[w] }))}
        onChange={(w) => set({ weekStart: w })}
      />

      <Head>{s.settings.timePresets}</Head>
      <Text style={[type.caption, { color: c.muted }]}>{s.helper.timePresets}</Text>
      {(['morning', 'afternoon', 'evening'] as const).map((k) => (
        <Press
          key={k}
          onPress={() => editTime(k)}
          accessibilityRole="button"
          accessibilityLabel={`Change ${s.label[k]} time, now ${formatTimeLabel(timePresets[k], is24h)}`}
          style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52 }}
        >
          <Text style={[type.body, { color: c.text, flex: 1 }]}>{s.label[k]}</Text>
          <Text style={[type.strong, { color: c.accentText }]}>{formatTimeLabel(timePresets[k], is24h)}</Text>
        </Press>
      ))}

      <Head>{s.settings.autoDelete}</Head>
      <Text style={[type.caption, { color: c.muted }]}>{s.helper.autoDelete}</Text>
      <Option label={s.settings.off} on={autoDeleteDays === null} onPress={() => set({ autoDeleteDays: null })} />
      {([7, 14, 21, 30] as const).map((n) => (
        <Option key={n} label={s.settings.days(n)} on={autoDeleteDays === n} onPress={() => set({ autoDeleteDays: n })} />
      ))}
    </ScrollView>
    </View>
  );
}
