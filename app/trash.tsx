import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Alert, FlatList, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconButton } from '../src/components/Header';
import { Press } from '../src/components/Press';
import { TRASH_DAYS } from '../src/store/reducer';
import { useStore } from '../src/store/StoreProvider';
import { s } from '../src/strings';
import { radius, space, type, useColors } from '../src/theme';

const DAY = 86400000;

// Deleted todos wait here for 30 days. Restore, or delete for good.
export default function Trash() {
  const { data, dispatch } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const now = Date.now();

  const forever = (ids: string[], title: string) =>
    Alert.alert(title, undefined, [
      { text: s.label.cancel, style: 'cancel' },
      { text: s.trash.delete, style: 'destructive', onPress: () => dispatch({ type: 'purge', ids }) },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header
        title={s.trash.title}
        back
        right={data.trash.length ? <IconButton icon="delete-sweep-outline" label={s.trash.empty} onPress={() => forever(data.trash.map((x) => x.todo.id), s.trash.emptyAsk)} /> : undefined}
      />
      <FlatList
        data={data.trash}
        keyExtractor={(x) => x.todo.id}
        contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: insets.bottom + space.xl, gap: space.sm }}
        ListEmptyComponent={<Text style={[type.body, { color: c.muted, textAlign: 'center', paddingTop: space.xl * 2 }]}>{s.empty.trash}</Text>}
        renderItem={({ item }) => {
          const left = Math.max(1, Math.ceil((item.deletedAt + TRASH_DAYS * DAY - now) / DAY));
          return (
            <View style={[styles.card, { backgroundColor: c.surface }]}>
              <View style={{ flex: 1 }}>
                <Text style={[type.body, { color: c.text }]} numberOfLines={2}>{item.todo.text}</Text>
                <Text style={[type.caption, { color: c.muted }]}>{s.daysLeft(left)}</Text>
              </View>
              <Press
                onPress={() => {
                  dispatch({ type: 'restore', ids: [item.todo.id] });
                  ToastAndroid.show(s.restored(1), ToastAndroid.SHORT);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${s.trash.restore}: ${item.todo.text}`}
                style={styles.btn}
              >
                <MaterialCommunityIcons name="restore" size={24} color={c.accentText} />
              </Press>
              <Press
                onPress={() => forever([item.todo.id], s.trash.delete)}
                accessibilityRole="button"
                accessibilityLabel={`${s.trash.delete}: ${item.todo.text}`}
                style={styles.btn}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={24} color={c.danger} />
              </Press>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingLeft: space.md, paddingVertical: space.sm, borderRadius: radius.md, minHeight: 56 },
  btn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
