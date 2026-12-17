import { Press } from '../src/components/Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { ScrollView, Share, Switch, Text, ToastAndroid, useColorScheme, View } from 'react-native';
import { Header } from '../src/components/Header';
import { formatTimeLabel, phoneIs24h } from '../src/logic/dates';
import { toMarkdown } from '../src/logic/markdown';
import { ensurePermission, sendTest } from '../src/notifications';
import { useStore } from '../src/store/StoreProvider';
import { ACCENT_NAMES, Settings, WeekStart } from '../src/store/types';
import { s } from '../src/strings';
import { ACCENTS, radius, space, type, useColors } from '../src/theme';

// Switch row. Top level, so the Switch keeps its state (and slide animation) across re-renders.
function Toggle({ label, help, value, onChange }: { label: string; help?: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, marginTop: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md, backgroundColor: c.surface }}>
      <View style={{ flex: 1 }}>
        <Text style={[type.body, { color: c.text }]}>{label}</Text>
        {!!help && <Text style={[type.caption, { color: c.muted }]}>{help}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: c.accent, false: c.border }}
        thumbColor={value ? c.accentText : c.muted}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const set = (patch: Partial<Settings>) => dispatch({ type: 'setSettings', patch });
  const { theme, accent, showTabCounts, autoDeleteDays, weekStart, timePresets, haptics, amoled, nudgeOn, nudgeTime, autoCapitalize, notesPreview } = data.settings;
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
  // Turning the nudge on is the moment we ask for notification permission; if refused it stays off.
  const setNudge = async (on: boolean) => {
    if (on && !(await ensurePermission())) return void ToastAndroid.show(s.notif.blocked, ToastAndroid.LONG);
    set({ nudgeOn: on });
  };
  const testNotification = async () =>
    ToastAndroid.show((await sendTest()) ? s.notif.testSent : s.notif.blocked, ToastAndroid.LONG);
  const editNudgeTime = () => {
    const [h, m] = nudgeTime.split(':').map(Number);
    DateTimePickerAndroid.open({
      value: new Date(2000, 0, 1, h, m),
      mode: 'time',
      is24Hour: is24h,
      onChange: (e, d) => {
        if (e.type === 'set' && d) set({ nudgeTime: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` });
      },
    });
  };
  const exportMarkdown = () => Share.share({ title: s.appName, message: toMarkdown(data, is24h) }).catch(() => {});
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

      <Toggle label={s.settings.amoled} help={s.settings.amoledHelp} value={amoled} onChange={(v) => set({ amoled: v })} />
      <Toggle label={s.settings.counts} value={showTabCounts} onChange={(v) => set({ showTabCounts: v })} />
      <Toggle label={s.settings.haptics} help={s.settings.hapticsHelp} value={haptics} onChange={(v) => set({ haptics: v })} />
      <Toggle label={s.settings.autoCapitalize} help={s.settings.autoCapitalizeHelp} value={autoCapitalize} onChange={(v) => set({ autoCapitalize: v })} />
      <Toggle label={s.settings.notesPreview} help={s.settings.notesPreviewHelp} value={notesPreview} onChange={(v) => set({ notesPreview: v })} />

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

      <Head>{s.settings.nudge}</Head>
      <Toggle label={s.settings.nudge} help={s.settings.nudgeHelp} value={nudgeOn} onChange={setNudge} />
      {nudgeOn && (
        <Press
          onPress={editNudgeTime}
          accessibilityRole="button"
          accessibilityLabel={`${s.settings.nudgeTime}, now ${formatTimeLabel(nudgeTime, is24h)}`}
          style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52 }}
        >
          <Text style={[type.body, { color: c.text, flex: 1 }]}>{s.settings.nudgeTime}</Text>
          <Text style={[type.strong, { color: c.accentText }]}>{formatTimeLabel(nudgeTime, is24h)}</Text>
        </Press>
      )}

      <Press
        onPress={testNotification}
        accessibilityRole="button"
        accessibilityLabel={s.settings.testNotif}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, marginTop: space.sm, paddingHorizontal: space.md, gap: space.md, borderRadius: radius.md, backgroundColor: c.surface }}
      >
        <MaterialCommunityIcons name="bell-ring-outline" size={24} color={c.text} />
        <View style={{ flex: 1 }}>
          <Text style={[type.body, { color: c.text }]}>{s.settings.testNotif}</Text>
          <Text style={[type.caption, { color: c.muted }]}>{s.settings.testNotifHelp}</Text>
        </View>
      </Press>

      <Head>{s.settings.autoDelete}</Head>
      <Text style={[type.caption, { color: c.muted }]}>{s.helper.autoDelete}</Text>
      <Option label={s.settings.off} on={autoDeleteDays === null} onPress={() => set({ autoDeleteDays: null })} />
      {([7, 14, 21, 30] as const).map((n) => (
        <Option key={n} label={s.settings.days(n)} on={autoDeleteDays === n} onPress={() => set({ autoDeleteDays: n })} />
      ))}

      <Head>{s.settings.data}</Head>
      <Press
        onPress={exportMarkdown}
        accessibilityRole="button"
        accessibilityLabel={s.settings.export}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, marginTop: space.sm, paddingHorizontal: space.md, gap: space.md, borderRadius: radius.md, backgroundColor: c.surface }}
      >
        <MaterialCommunityIcons name="export-variant" size={24} color={c.text} />
        <View style={{ flex: 1 }}>
          <Text style={[type.body, { color: c.text }]}>{s.settings.export}</Text>
          <Text style={[type.caption, { color: c.muted }]}>{s.settings.exportHelp}</Text>
        </View>
      </Press>
    </ScrollView>
    </View>
  );
}
