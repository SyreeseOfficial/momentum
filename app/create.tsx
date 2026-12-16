import { router, useLocalSearchParams } from 'expo-router';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Alert, BackHandler, Pressable, ScrollView, Text, TextInput, type TextInputInstance, ToastAndroid, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDays, dateKey, formatDateLabel, formatTimeLabel, phoneIs24h, today } from '../src/logic/dates';
import { splitPastedLines } from '../src/logic/splitPastedLines';
import { makeTodo } from '../src/store/reducer';
import { useStore } from '../src/store/StoreProvider';
import { s } from '../src/strings';
import { radius, space, type, useColors } from '../src/theme';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export default function Create() {
  const { data, dispatch } = useStore();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = id ? data.todos.find((t) => t.id === id) : undefined; // set = edit mode
  const [cat, setCat] = useState(editing?.categoryId ?? 'inbox'); // new todos start on Inbox
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(editing?.text ?? '');
  const [date, setDate] = useState<string | null>(editing?.date ?? null);
  const [time, setTime] = useState<string | null>(editing?.time ?? null);
  const [important, setImportant] = useState(editing?.important ?? false);
  const input = useRef<TextInputInstance>(null);
  const textRef = useRef('');
  textRef.current = text;
  const is24h = phoneIs24h();
  const todayKey = today();

  // Native pickers close the keyboard; bring it back when they close.
  const pick = (mode: 'date' | 'time', onPick: (d: Date) => void) =>
    DateTimePickerAndroid.open({
      value: new Date(),
      mode,
      onChange: (e, d) => {
        if (e.type === 'set' && d) onPick(d);
        input.current?.focus();
      },
    });

  const saveEdit = () => {
    if (!editing) return;
    const lines = splitPastedLines(textRef.current);
    // Clearing all the text keeps the old text.
    dispatch({
      type: 'update',
      id: editing.id,
      patch: { text: lines.join(' ') || editing.text, categoryId: cat, date, time: date ? time : null, important },
    });
  };

  // Leave: edits save quietly; a new todo asks first only if there is unsent text.
  const close = () => {
    if (editing) {
      saveEdit();
      return router.back();
    }
    if (!textRef.current.trim()) return router.back();
    Alert.alert('Unsent todo', undefined, [
      { text: s.label.keepTyping, style: 'cancel' },
      { text: s.label.discardTodo, style: 'destructive', onPress: () => router.back() },
    ]);
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const submit = () => {
    if (editing) return close(); // enter closes in edit mode
    const lines = splitPastedLines(text);
    if (!lines.length) return; // empty + enter does nothing
    const now = Date.now();
    const extra = { date, time: date ? time : null, important };
    dispatch({ type: 'add', todos: lines.map((l) => makeTodo(l, now, newId(), cat, extra)) });
    const name = data.categories.find((x) => x.id === cat)?.name ?? 'Inbox';
    ToastAndroid.show(s.added(name), ToastAndroid.SHORT);
    setText('');
    setCat('inbox'); // everything resets after each add
    setDate(null);
    setTime(null);
    setImportant(false);
  };

  const swipeDown = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetY(30)
    .failOffsetX([-30, 30])
    .onEnd((e) => e.translationY > 80 && closeRef.current());

  return (
    <GestureDetector gesture={swipeDown}>
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.md, paddingHorizontal: space.screen, paddingBottom: space.md }}>
        <TextInput
          ref={input}
          autoFocus
          multiline
          submitBehavior="submit"
          returnKeyType="done"
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          placeholder={s.helper.placeholder}
          placeholderTextColor={c.muted}
          accessibilityLabel="Todo text"
          style={[type.input, { color: c.text }]}
        />
        <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.md }}>
          {[{ id: 'inbox', name: 'Inbox', icon: 'inbox' as string | null }, ...data.categories].map((x) => {
            const on = x.id === cat;
            return (
              <Pressable
                key={x.id}
                onPress={() => setCat(x.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Category ${x.name}`}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.md, marginRight: space.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent : c.bg }}
              >
                <MaterialCommunityIcons name={(x.icon ?? 'folder-outline') as any} size={18} color={on ? '#fff' : c.text} />
                <Text style={[type.body, { marginLeft: space.xs, color: on ? '#fff' : c.text }]}>{x.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md }}>
          <Chip on={date === todayKey} icon="calendar-today" label={s.label.today} onPress={() => setDate(date === todayKey ? null : todayKey)} />
          <Chip on={date === addDays(todayKey, 1)} icon="calendar-arrow-right" label={s.label.tomorrow} onPress={() => setDate(date === addDays(todayKey, 1) ? null : addDays(todayKey, 1))} />
          {date && date !== todayKey && date !== addDays(todayKey, 1) ? (
            <Chip on icon="calendar-edit" label={formatDateLabel(date, todayKey)} a11y={s.label.clearDate} onPress={() => setDate(null)} />
          ) : (
            <Chip on={false} icon="calendar-month-outline" label="" a11y={s.label.pickDate} onPress={() => pick('date', (d) => setDate(dateKey(d)))} />
          )}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
          <Chip
            on={!!time}
            disabled={!date}
            icon="clock-outline"
            label={time ? formatTimeLabel(time, is24h) : 'Time'}
            a11y={time ? s.label.clearTime : s.label.pickTime}
            onPress={() => (time ? setTime(null) : pick('time', (d) => setTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)))}
          />
          <Chip on={important} icon={important ? 'flag' : 'flag-outline'} label={s.label.important} onPress={() => setImportant(!important)} />
        </View>
        {!date && <Text style={[type.caption, { color: c.muted, marginTop: space.xs }]}>{s.helper.pickDate}</Text>}
      </View>
    </GestureDetector>
  );
}

function Chip({ on, icon, label, a11y, disabled, onPress }: { on: boolean; icon: string; label: string; a11y?: string; disabled?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: on, disabled: !!disabled }}
      accessibilityLabel={a11y ?? label}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1, opacity: disabled ? 0.4 : 1, borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent : c.bg }}
    >
      <MaterialCommunityIcons name={icon as any} size={18} color={on ? '#fff' : c.text} />
      {!!label && <Text style={[type.body, { marginLeft: space.xs, color: on ? '#fff' : c.text }]}>{label}</Text>}
    </Pressable>
  );
}
