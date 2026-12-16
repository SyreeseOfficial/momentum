import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { Pressable, ScrollView, Switch, Text, useColorScheme, View } from 'react-native';
import { MenuButton } from '../src/components/MenuButton';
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
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space.md }}
    >
      <MaterialCommunityIcons name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={on ? c.accentText : c.muted} />
      <Text style={[type.body, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
  const Head = ({ children }: { children: string }) => (
    <Text style={[type.label, { color: c.muted, marginTop: space.xl, marginBottom: space.xs }]}>{children}</Text>
  );

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.xl }}>
      <Stack.Screen options={{ headerRight: () => <MenuButton /> }} />

      <Head>{s.settings.theme}</Head>
      {(['light', 'dark', 'system'] as const).map((t) => (
        <Option key={t} label={s.settings.themes[t]} on={theme === t} onPress={() => set({ theme: t })} />
      ))}

      <Head>{s.settings.accent}</Head>
      <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.sm }}>
        {ACCENT_NAMES.map((n) => (
          <Pressable
            key={n}
            onPress={() => set({ accent: n })}
            accessibilityRole="radio"
            accessibilityState={{ selected: accent === n }}
            accessibilityLabel={s.settings.accents[n]}
            style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: ACCENTS[n][scheme].accent, alignItems: 'center', justifyContent: 'center' }}
          >
            {accent === n && <MaterialCommunityIcons name="check" size={24} color={ACCENTS[n][scheme].onAccent} />}
          </Pressable>
        ))}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, marginTop: space.xl }}>
        <Text style={[type.body, { color: c.text, flex: 1 }]}>{s.settings.counts}</Text>
        <Switch
          value={showTabCounts}
          onValueChange={(v) => set({ showTabCounts: v })}
          accessibilityLabel={s.settings.counts}
          trackColor={{ true: c.accent }}
        />
      </View>

      <Head>{s.settings.autoDelete}</Head>
      <Text style={[type.caption, { color: c.muted }]}>{s.helper.autoDelete}</Text>
      <Option label={s.settings.off} on={autoDeleteDays === null} onPress={() => set({ autoDeleteDays: null })} />
      {([7, 14, 21, 30] as const).map((n) => (
        <Option key={n} label={s.settings.days(n)} on={autoDeleteDays === n} onPress={() => set({ autoDeleteDays: n })} />
      ))}
    </ScrollView>
  );
}
