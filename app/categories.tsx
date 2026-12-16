import { Press } from '../src/components/Press';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { EmptyState } from '../src/components/EmptyState';
import { Header } from '../src/components/Header';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import { useStore } from '../src/store/StoreProvider';
import { Category } from '../src/store/types';
import { s } from '../src/strings';
import { radius, space, type, useColors } from '../src/theme';

export default function Categories() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();

  const renderItem = ({ item, drag, isActive }: RenderItemParams<Category>) => (
    <ScaleDecorator>
      <Press
        onPress={() => router.push({ pathname: '/category-edit', params: { id: item.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        style={[styles.row, { backgroundColor: isActive ? c.border : c.surface }]}
      >
        <MaterialCommunityIcons name={(item.icon as any) ?? 'folder-outline'} size={24} color={c.text} />
        <Text style={[type.body, { color: c.text, flex: 1, marginLeft: space.md }]}>{item.name}</Text>
        <Press
          onPressIn={drag}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Reorder ${item.name}`}
        >
          <MaterialCommunityIcons name="drag-horizontal-variant" size={28} color={c.muted} />
        </Press>
      </Press>
    </ScaleDecorator>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={s.label.manageCategories} back />
      <Press
        onPress={() => router.push('/category-edit')}
        accessibilityRole="button"
        accessibilityLabel={s.label.newCategory}
        style={[styles.new, { backgroundColor: c.accent }]}
      >
        <MaterialCommunityIcons name="plus" size={22} color={c.onAccent} />
        <Text style={[type.strong, { color: c.onAccent, marginLeft: space.sm }]}>{s.label.newCategory}</Text>
      </Press>
      {data.categories.length === 0 && <EmptyState icon="folder-outline" message={s.empty.noCategories} />}
      <DraggableFlatList
        data={data.categories}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        renderItem={renderItem}
        onDragEnd={({ data: d }) => dispatch({ type: 'reorderCategories', ids: d.map((x) => x.id) })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  new: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: space.screen, marginBottom: space.md, minHeight: 52, borderRadius: radius.md },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, marginHorizontal: space.screen, marginBottom: space.sm, paddingHorizontal: space.md, borderRadius: radius.md },
});
