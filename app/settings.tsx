import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { MenuButton } from '../src/components/MenuButton';
import { useStore } from '../src/store/StoreProvider';
import { Settings } from '../src/store/types';
import { s } from '../src/strings';
import { space, type, useColors } from '../src/theme';

export default function SettingsScreen() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const set = (patch: Partial<Settings>) => dispatch({ type: 'setSettings', patch });
  const { theme, showTabCounts, autoDeleteDays } = data.settings;

  const Option = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space.md }}
    >
      <MaterialCommunityIcons name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={on ? c.accent : c.muted} />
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

      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, marginTop: space.sm }}>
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
