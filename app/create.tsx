import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, TextInput, ToastAndroid, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { splitPastedLines } from '../src/logic/splitPastedLines';
import { makeTodo } from '../src/store/reducer';
import { useStore } from '../src/store/StoreProvider';
import { s } from '../src/strings';
import { font, space, useColors } from '../src/theme';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export default function Create() {
  const { dispatch } = useStore();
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
    dispatch({ type: 'add', todos: lines.map((l) => makeTodo(l, now, newId())) });
    ToastAndroid.show(s.added('Inbox'), ToastAndroid.SHORT);
    setText('');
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
      </View>
    </GestureDetector>
  );
}
