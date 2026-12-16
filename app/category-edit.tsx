import { Press } from '../src/components/Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Header } from '../src/components/Header';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ICONS } from '../src/icons';
import { validateCategoryName } from '../src/logic/validateCategoryName';
import { useUndo } from '../src/components/UndoHost';
import { useStore } from '../src/store/StoreProvider';
import { s } from '../src/strings';
import { radius, space, type, useColors } from '../src/theme';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// No `id` param = new category. With `id` = rename / change icon / remove.
export default function CategoryEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, dispatch } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const showUndo = useUndo();
  const existing = data.categories.find((x) => x.id === id);
  const [name, setName] = useState(existing?.name ?? '');
  const [icon, setIcon] = useState<string | null>(existing?.icon ?? null);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const err = validateCategoryName(name, data.categories, existing?.id);
    if (err) return setError(err);
    const clean = name.trim();
    if (existing) dispatch({ type: 'editCategory', id: existing.id, name: clean, icon });
    else dispatch({ type: 'addCategory', category: { id: newId(), name: clean, icon } });
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    const todoIds = data.todos.filter((t) => t.categoryId === existing.id).map((t) => t.id);
    const n = todoIds.length;
    const index = data.categories.findIndex((x) => x.id === existing.id);
    Alert.alert(s.removeAsk(existing.name, n), undefined, [
      { text: s.label.cancel, style: 'cancel' },
      {
        text: s.label.removeCategory,
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'removeCategory', id: existing.id });
          showUndo(s.removedCategory(existing.name, n), () => dispatch({ type: 'restoreCategory', category: existing, index, todoIds }));
          router.back();
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
    <Header title={existing ? existing.name : s.label.newCategory} back />
    <ScrollView contentContainerStyle={{ padding: space.screen, paddingBottom: space.screen + insets.bottom }} keyboardShouldPersistTaps="handled">
      <TextInput
        autoFocus={!existing}
        value={name}
        onChangeText={(t) => { setName(t); setError(null); }}
        onSubmitEditing={save}
        returnKeyType="done"
        underlineColorAndroid="transparent"
        placeholder={s.label.categoryName}
        placeholderTextColor={c.muted}
        accessibilityLabel={s.label.categoryName}
        style={[styles.input, { color: c.text, borderColor: error ? c.danger : c.border }]}
      />
      {error && <Text style={[type.caption, { color: c.danger, marginTop: space.xs }]}>{error}</Text>}

      <Text style={[type.label, { color: c.muted, marginTop: space.xl, marginBottom: space.sm }]}>{s.label.iconOptional}</Text>
      <View style={styles.grid}>
        {ICONS.map((n) => (
          <Press
            key={n}
            onPress={() => setIcon(icon === n ? null : n)}
            accessibilityRole="button"
            accessibilityLabel={`Icon ${n}`}
            accessibilityState={{ selected: icon === n }}
            style={[styles.cell, { borderColor: icon === n ? c.accent : 'transparent' }]}
          >
            <MaterialCommunityIcons name={n} size={26} color={icon === n ? c.accentText : c.text} />
          </Press>
        ))}
      </View>

      <Press
        onPress={save}
        accessibilityRole="button"
        accessibilityLabel={s.label.saveCategory}
        style={[styles.btn, { backgroundColor: c.accent }]}
      >
        <Text style={[type.strong, { color: c.onAccent }]}>{s.label.saveCategory}</Text>
      </Press>
      {existing && (
        <Press onPress={remove} accessibilityRole="button" accessibilityLabel={s.label.removeCategory} style={styles.btn}>
          <Text style={[type.body, { color: c.danger }]}>{s.label.removeCategory}</Text>
        </Press>
      )}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { ...type.input, borderWidth: 1, borderRadius: radius.md, padding: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '12.5%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderRadius: radius.sm },
  btn: { alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: radius.md, marginTop: space.lg },
});
