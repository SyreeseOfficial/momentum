import { IconButton } from '../src/components/Header';
import { Press } from '../src/components/Press';
import { router, useLocalSearchParams } from 'expo-router';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Alert, BackHandler, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, type TextInputInstance, ToastAndroid, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDays, dateKey, formatDateLabel, formatTimeLabel, nextWeekKey, phoneIs24h, resolveWeekStart, today, weekendKey } from '../src/logic/dates';
import { fromNow, impliedDate, parseDateWords } from '../src/logic/dateWords';
import { tick } from '../src/haptics';
import { newId } from '../src/logic/newId';
import { capitalizeFirst, LONG_TODO } from '../src/logic/text';
import { splitPastedLines } from '../src/logic/splitPastedLines';
import { ensurePermission } from '../src/notifications';
import { makeTodo } from '../src/store/reducer';
import { useStore } from '../src/store/StoreProvider';
import { Subtask } from '../src/store/types';
import { s } from '../src/strings';
import { radius, space, type, useColors } from '../src/theme';

export default function Create() {
  const { data, dispatch } = useStore();
  const { id, date: dateParam, cat: catParam } = useLocalSearchParams<{ id?: string; date?: string; cat?: string }>(); // date: calendar's day, cat: the empty page's category, new todos only
  const editing = id ? data.todos.find((t) => t.id === id) : undefined; // set = edit mode
  const [cat, setCat] = useState(editing?.categoryId ?? (data.categories.some((x) => x.id === catParam) ? catParam! : 'inbox')); // new todos start on Inbox
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(editing?.text ?? '');
  const [date, setDate] = useState<string | null>(editing ? editing.date : /^\d{4}-\d{2}-\d{2}$/.test(dateParam ?? '') ? dateParam! : null);
  const [time, setTime] = useState<string | null>(editing?.time ?? null);
  const [important, setImportant] = useState(editing?.important ?? false);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [steps, setSteps] = useState<Subtask[]>(editing?.subtasks ?? []); // checklist, edit screen only
  const [stepsOpen, setStepsOpen] = useState(false); // folded until asked for
  const [focusStep, setFocusStep] = useState<string | null>(null); // the step that just got added
  const input = useRef<TextInputInstance>(null);
  const textRef = useRef('');
  textRef.current = text;
  const is24h = phoneIs24h();
  const opened = new Date();
  const todayKey = today(opened);
  const { timePresets, weekStart, autoCapitalize } = data.settings;
  // "In 1h" / "In 3h": same-day only, so one that would land after midnight is not offered.
  const soon = [1, 3].map((h) => ({ h, ...fromNow(opened, h * 60) })).filter((x) => x.date === todayKey);

  // One-tap dates. When two land on the same day (Friday: Tomorrow = Weekend) only the first lights up.
  const datePresets = [
    { id: 'today', label: s.label.today, date: todayKey },
    { id: 'tomorrow', label: s.label.tomorrow, date: addDays(todayKey, 1) },
    { id: 'nextWeek', label: s.label.nextWeek, date: nextWeekKey(todayKey, resolveWeekStart(weekStart)) },
    { id: 'weekend', label: s.label.weekend, date: weekendKey(todayKey) },
  ];
  const datePreset = datePresets.find((p) => p.date === date);
  const timeList = [
    { id: 'morning', label: s.label.morning, value: timePresets.morning },
    { id: 'afternoon', label: s.label.afternoon, value: timePresets.afternoon },
    { id: 'evening', label: s.label.evening, value: timePresets.evening },
  ];
  const timePreset = timeList.find((p) => p.value === time);

  // Date words typed at the end ("fri 3pm") beat the chips (the calendar can pre-fill a date).
  // Hinted while typing, applied and stripped on add. Not used when editing.
  const withWords = (line: string, now: Date) => {
    const w = parseDateWords(line, now);
    const d = w.date ?? date ?? (w.time ? impliedDate(w.time, now) : null);
    return { text: w.text, date: d, time: d ? (w.time ?? time) : null, typedDate: !!w.date || (!!w.time && !date), typedTime: !!w.time };
  };
  const typed = splitPastedLines(text);
  const peek = !editing && typed.length === 1 ? withWords(typed[0], new Date()) : null;
  // Rows show one line, so a long title is better as a short one plus Notes. One line of a paste is judged on its own.
  const longest = editing ? typed.join(' ').length : Math.max(0, ...typed.map((l) => l.length));
  const hint = [
    peek?.typedDate && peek.date ? formatDateLabel(peek.date, todayKey) : null,
    peek?.typedTime && peek.time ? formatTimeLabel(peek.time, is24h) : null,
  ].filter(Boolean).join(', ');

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

  const addStep = () => {
    if (steps.length && !steps[steps.length - 1].text.trim()) return; // one empty step at a time
    const id = newId();
    setSteps((l) => [...l, { id, text: '', done: false }]);
    setFocusStep(id);
    setStepsOpen(true);
  };

  const saveEdit = () => {
    if (!editing) return;
    const lines = splitPastedLines(textRef.current, false); // editing keeps what you typed, "1." and all
    // Clearing all the text keeps the old text.
    const patch = {
      text: lines.join(' ') || editing.text,
      notes: notes.trimEnd(),
      subtasks: steps.map((x) => ({ ...x, text: x.text.trim() })).filter((x) => x.text),
      categoryId: cat,
      date,
      time: date ? time : null,
      important,
    };
    // Opening a todo and leaving is not an edit (the stale hint reads the edit time).
    const same =
      patch.text === editing.text && patch.notes === (editing.notes ?? '') && patch.categoryId === editing.categoryId &&
      patch.date === editing.date && patch.time === editing.time && patch.important === editing.important &&
      JSON.stringify(patch.subtasks) === JSON.stringify(editing.subtasks ?? []);
    if (same) return;
    dispatch({ type: 'update', id: editing.id, patch, now: Date.now() });
    if (date && time) ensurePermission(); // first timed todo: this is when we ask to notify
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

  const add = (lines: string[]) => {
    const now = new Date();
    dispatch({
      type: 'add',
      todos: lines.map((l) => {
        const w = withWords(l, now);
        return makeTodo(autoCapitalize ? capitalizeFirst(w.text) : w.text, now.getTime(), newId(), cat, { date: w.date, time: w.time, important });
      }),
    });
    tick(); // a tick: it saved, no need to look
    if (lines.some((l) => withWords(l, now).time)) ensurePermission(); // first timed todo: this is when we ask to notify
    const name = data.categories.find((x) => x.id === cat)?.name ?? s.group.inbox;
    ToastAndroid.show(s.added(name), ToastAndroid.SHORT);
    setText('');
    setCat('inbox'); // everything resets after each add
    setDate(null);
    setTime(null);
    setImportant(false);
  };

  const submit = () => {
    if (editing) return close(); // enter closes in edit mode
    const lines = splitPastedLines(text);
    if (!lines.length) return; // empty + enter does nothing
    if (lines.length === 1) return add(lines);
    // Only a paste can hold several lines (Enter saves). Say how many before splitting, and allow keeping it as one.
    Alert.alert(s.label.pasteAsk(lines.length), s.label.pasteBody, [
      { text: s.label.cancel, style: 'cancel' },
      { text: s.label.addAsOne, onPress: () => add([lines.join(' ')]) },
      { text: s.label.addN(lines.length), onPress: () => add(lines) },
    ]);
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
        {longest > LONG_TODO && (
          <Text style={[type.caption, { color: c.muted, paddingHorizontal: space.screen, paddingVertical: space.sm }]}>{s.helper.long(longest, !!editing)}</Text>
        )}
        {editing && (
          <View style={{ height: 112, paddingHorizontal: space.screen, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }}>
            <Text style={[type.label, { color: c.muted, paddingTop: space.cozy }]}>{s.label.notes}</Text>
            <TextInput
              multiline
              value={notes}
              onChangeText={setNotes}
              accessibilityLabel={s.label.notes}
              textAlignVertical="top"
              style={[type.body, { color: c.text, flex: 1, paddingHorizontal: 0, paddingTop: space.xs }]}
            />
          </View>
        )}
        {editing && (
          <View style={{ paddingHorizontal: space.screen, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }}>
            <Press
              onPress={() => setStepsOpen(!stepsOpen)}
              accessibilityRole="button"
              accessibilityState={{ expanded: stepsOpen }}
              accessibilityLabel={s.label.checklist}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}
            >
              <Text style={[type.label, { color: c.muted, flex: 1 }]}>
                {s.label.checklist}
                {steps.length > 0 && `  ${steps.filter((x) => x.done).length}/${steps.length}`}
              </Text>
              <MaterialCommunityIcons name={stepsOpen ? 'chevron-up' : 'chevron-down'} size={24} color={c.muted} />
            </Press>
            {stepsOpen && (
              <ScrollView keyboardShouldPersistTaps="always" style={{ maxHeight: 176 }}>
                {steps.map((x) => (
                  <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
                    <Press
                      onPress={() => setSteps(steps.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)))}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: x.done }}
                      accessibilityLabel={s.label.toggleStep(x.text, x.done)}
                      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <MaterialCommunityIcons name={x.done ? 'check-circle' : 'circle-outline'} size={24} color={x.done ? c.accentText : c.muted} />
                    </Press>
                    <TextInput
                      value={x.text}
                      onChangeText={(t) => setSteps(steps.map((y) => (y.id === x.id ? { ...y, text: t } : y)))}
                      onSubmitEditing={() => addStep()}
                      autoFocus={x.id === focusStep}
                      returnKeyType="next"
                      submitBehavior="submit"
                      accessibilityLabel={s.label.checklist}
                      style={[type.body, { flex: 1, color: x.done ? c.muted : c.text, paddingVertical: space.sm }, x.done && { textDecorationLine: 'line-through' }]}
                    />
                    <Press
                      onPress={() => setSteps(steps.filter((y) => y.id !== x.id))}
                      accessibilityRole="button"
                      accessibilityLabel={s.label.removeStep}
                      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <MaterialCommunityIcons name="close" size={20} color={c.muted} />
                    </Press>
                  </View>
                ))}
                <Press onPress={addStep} accessibilityRole="button" accessibilityLabel={s.label.addStep} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.sm }}>
                  <View style={{ width: 44, alignItems: 'center' }}>
                    <MaterialCommunityIcons name="plus" size={24} color={c.accentText} />
                  </View>
                  <Text style={[type.body, { color: c.accentText }]}>{s.label.addStep}</Text>
                </Press>
              </ScrollView>
            )}
          </View>
        )}
        <View style={{ gap: space.sm, paddingHorizontal: space.screen, paddingBottom: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: space.sm }}>
              {[{ id: 'inbox', name: s.group.inbox, icon: 'inbox' as string | null }, ...data.categories].map((x) => {
                const on = x.id === cat;
                return (
                  <Press
                    key={x.id}
                    onPress={() => setCat(x.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`Category ${x.name}`}
                    style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: on ? c.accent : c.surface }}
                  >
                    <MaterialCommunityIcons name={(x.icon ?? 'folder-outline') as any} size={18} color={on ? c.onAccent : c.text} />
                    <Text style={[type.body, { marginLeft: space.xs, color: on ? c.onAccent : c.text }]}>{x.name}</Text>
                  </Press>
                );
              })}
            </ScrollView>
            <Press
              onPress={submit}
              accessibilityRole="button"
              accessibilityLabel={editing ? s.label.saveTodo : s.label.addTodo}
              style={{ width: 56, height: 56, borderRadius: radius.pill, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}
            >
              <MaterialCommunityIcons name={editing ? 'check' : 'arrow-up'} size={28} color={c.onAccent} />
            </Press>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: space.sm }}>
              {datePresets.map((p) => (
                <Chip key={p.id} on={datePreset?.id === p.id} label={p.label} onPress={() => setDate(date === p.date ? null : p.date)} />
              ))}
            </ScrollView>
            {date && !datePreset ? (
              <Chip on icon="calendar-edit" label={formatDateLabel(date, todayKey)} a11y={s.label.clearDate} onPress={() => setDate(null)} />
            ) : (
              <Chip on={false} icon="calendar-month-outline" a11y={s.label.pickDate} onPress={() => pick('date', (d) => setDate(dateKey(d)))} />
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: space.sm }}>
              {soon.map((x) => {
                const sel = date === x.date && time === x.time;
                return (
                  <Chip
                    key={x.h}
                    on={sel && !timePreset}
                    label={s.label.inHours(x.h)}
                    a11y={s.label.inHoursA11y(x.h)}
                    onPress={() => (sel ? setTime(null) : (setDate(x.date), setTime(x.time)))}
                  />
                );
              })}
              {timeList.map((p) => (
                <Chip
                  key={p.id}
                  on={timePreset?.id === p.id}
                  disabled={!date}
                  label={p.label}
                  a11y={`${p.label}, ${formatTimeLabel(p.value, is24h)}`}
                  onPress={() => setTime(time === p.value ? null : p.value)}
                />
              ))}
              <Chip
                on={!!time && !timePreset}
                disabled={!date}
                icon="clock-outline"
                label={time && !timePreset ? formatTimeLabel(time, is24h) : ''}
                a11y={time && !timePreset ? s.label.clearTime : s.label.pickTime}
                onPress={() => (time && !timePreset ? setTime(null) : pick('time', (d) => setTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)))}
              />
            </ScrollView>
            <Chip on={important} icon={important ? 'flag' : 'flag-outline'} a11y={s.label.important} onPress={() => setImportant(!important)} />
          </View>
          {!editing && typed.length > 1 ? (
            <Text style={[type.caption, { color: c.accentText }]}>{s.helper.pasteCount(typed.length)}</Text>
          ) : hint ? (
            <Text style={[type.caption, { color: c.accentText }]}>{s.label.willSet(hint)}</Text>
          ) : !date ? (
            <Text style={[type.caption, { color: c.muted }]}>{s.helper.pickDate}</Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </GestureDetector>
  );
}

function Chip({ on, icon, label = '', a11y, disabled, onPress }: { on: boolean; icon?: string; label?: string; a11y?: string; disabled?: boolean; onPress: () => void }) {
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
      {!!icon && <MaterialCommunityIcons name={icon as any} size={18} color={on ? c.onAccent : c.text} />}
      {!!label && <Text style={[type.body, { marginLeft: icon ? space.xs : 0, color: on ? c.onAccent : c.text }]}>{label}</Text>}
    </Press>
  );
}
