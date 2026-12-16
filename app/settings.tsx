import { Press } from '../src/components/Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScrollView, Switch, Text, useColorScheme, View } from 'react-native';
import { Header } from '../src/components/Header';
import { useStore } from '../src/store/StoreProvider';
import { ACCENT_NAMES, Settings } from '../src/store/types';
import { s } from '../src/strings';
import { ACCENTS, radius, space, type, useColors } from '../src/theme';

export default function SettingsScreen() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const set = (patch: Partial<Settings>) => dispatch({ type: 'setSettings', patch });
  const { theme, accent, showTabCounts, autoDeleteDays } = data.settings;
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
  const Head = ({ children }: { children: string }) => (
    <Text style={[type.label, { color: c.muted, marginTop: space.xl, marginBottom: space.xs }]}>{children}</Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
    <Header title={s.label.settings} back />
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.xl }}>

      <Head>{s.settings.theme}</Head>
      <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: radius.md, padding: space.xs, marginTop: space.sm }}>
        {(['light', 'dark', 'system'] as const).map((t) => (
          <Press
            key={t}
            onPress={() => set({ theme: t })}
            accessibilityRole="radio"
            accessibilityState={{ selected: theme === t }}
            style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: theme === t ? c.bg : 'transparent' }}
          >
            <Text style={[theme === t ? type.strong : type.body, { color: theme === t ? c.text : c.muted }]}>{s.settings.themes[t]}</Text>
          </Press>
        ))}
      </View>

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
