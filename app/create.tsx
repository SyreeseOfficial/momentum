import { IconButton } from '../src/components/Header';
import { Press } from '../src/components/Press';
import { router, useLocalSearchParams } from 'expo-router';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Alert, BackHandler, KeyboardAvoidingView, ScrollView, Text, TextInput, type TextInputInstance, ToastAndroid, View } from 'react-native';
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
    const name = data.categories.find((x) => x.id === cat)?.name ?? s.group.inbox;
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
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.screen }}>
          <IconButton icon="close" label={s.label.close} onPress={close} />
          <Text style={[type.title, { color: c.text }]}>{editing ? s.label.editTodo : s.label.newTodo}</Text>
        </View>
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
          textAlignVertical="top"
          style={[type.input, { color: c.text, flex: 1, paddingHorizontal: space.screen, paddingTop: space.lg }]}
        />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md, paddingHorizontal: space.screen, paddingBottom: space.md }}>
          <View style={{ flex: 1 }}>
            <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
              {[{ id: 'inbox', name: s.group.inbox, icon: 'inbox' as string | null }, ...data.categories].map((x) => {
                const on = x.id === cat;
                return (
                  <Press
                    key={x.id}
                    onPress={() => setCat(x.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`Category ${x.name}`}
                    style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.md, marginRight: space.sm, borderRadius: radius.pill, backgroundColor: on ? c.accent : c.surface }}
                  >
                    <MaterialCommunityIcons name={(x.icon ?? 'folder-outline') as any} size={18} color={on ? c.onAccent : c.text} />
                    <Text style={[type.body, { marginLeft: space.xs, color: on ? c.onAccent : c.text }]}>{x.name}</Text>
                  </Press>
                );
              })}
            </ScrollView>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
              <Chip on={date === todayKey} icon="calendar-today" label={s.label.today} onPress={() => setDate(date === todayKey ? null : todayKey)} />
              <Chip on={date === addDays(todayKey, 1)} icon="calendar-arrow-right" label={s.label.tomorrow} onPress={() => setDate(date === addDays(todayKey, 1) ? null : addDays(todayKey, 1))} />
              {date && date !== todayKey && date !== addDays(todayKey, 1) ? (
                <Chip on icon="calendar-edit" label={formatDateLabel(date, todayKey)} a11y={s.label.clearDate} onPress={() => setDate(null)} />
              ) : (
                <Chip on={false} icon="calendar-month-outline" label="" a11y={s.label.pickDate} onPress={() => pick('date', (d) => setDate(dateKey(d)))} />
              )}
              <Chip
                on={!!time}
                disabled={!date}
                icon="clock-outline"
                label={time ? formatTimeLabel(time, is24h) : s.label.time}
                a11y={time ? s.label.clearTime : s.label.pickTime}
                onPress={() => (time ? setTime(null) : pick('time', (d) => setTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)))}
              />
              <Chip on={important} icon={important ? 'flag' : 'flag-outline'} label="" a11y={s.label.important} onPress={() => setImportant(!important)} />
            </View>
            {!date && <Text style={[type.caption, { color: c.muted, marginTop: space.xs }]}>{s.helper.pickDate}</Text>}
          </View>
          <Press
            onPress={submit}
            accessibilityRole="button"
            accessibilityLabel={editing ? s.label.saveTodo : s.label.addTodo}
            style={{ width: 56, height: 56, borderRadius: radius.pill, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialCommunityIcons name={editing ? 'check' : 'arrow-up'} size={28} color={c.onAccent} />
          </Press>
        </View>
      </KeyboardAvoidingView>
    </GestureDetector>
  );
}

function Chip({ on, icon, label, a11y, disabled, onPress }: { on: boolean; icon: string; label: string; a11y?: string; disabled?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: on, disabled: !!disabled }}
      accessibilityLabel={a11y ?? label}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill, opacity: disabled ? 0.4 : 1, backgroundColor: on ? c.accent : c.surface }}
    >
      <MaterialCommunityIcons name={icon as any} size={18} color={on ? c.onAccent : c.text} />
      {!!label && <Text style={[type.body, { marginLeft: space.xs, color: on ? c.onAccent : c.text }]}>{label}</Text>}
    </Press>
  );
}
