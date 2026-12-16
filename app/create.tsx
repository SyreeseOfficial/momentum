import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Alert, BackHandler, Pressable, ScrollView, Text, TextInput, ToastAndroid, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { splitPastedLines } from '../src/logic/splitPastedLines';
import { makeTodo } from '../src/store/reducer';
import { useStore } from '../src/store/StoreProvider';
import { s } from '../src/strings';
import { font, space, useColors } from '../src/theme';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export default function Create() {
  const { data, dispatch } = useStore();
  const [cat, setCat] = useState('inbox'); // always starts on Inbox
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const textRef = useRef('');
  textRef.current = text;

  // Leave: ask first only if there is unsent text.
  const close = () => {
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
    const lines = splitPastedLines(text);
    if (!lines.length) return; // empty + enter does nothing
    const now = Date.now();
    dispatch({ type: 'add', todos: lines.map((l) => makeTodo(l, now, newId(), cat)) });
    const name = data.categories.find((x) => x.id === cat)?.name ?? 'Inbox';
    ToastAndroid.show(s.added(name), ToastAndroid.SHORT);
    setText('');
    setCat('inbox'); // chip resets after each add
  };

  const swipeDown = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetY(30)
    .failOffsetX([-30, 30])
    .onEnd((e) => e.translationY > 80 && closeRef.current());

  return (
    <GestureDetector gesture={swipeDown}>
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.md, padding: space.md }}>
        <TextInput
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
          style={{ fontSize: 18, color: c.text }}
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
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm, paddingHorizontal: space.md, marginRight: space.sm, borderRadius: 20, borderWidth: 1, borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent : c.bg }}
              >
                <MaterialCommunityIcons name={(x.icon ?? 'folder-outline') as any} size={18} color={on ? '#fff' : c.text} />
                <Text style={{ marginLeft: space.xs, color: on ? '#fff' : c.text, fontSize: font.body }}>{x.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </GestureDetector>
  );
}
