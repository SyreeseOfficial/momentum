import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { radius, space, type, useColors } from '../theme';

export type SheetOption = { label: string; icon: string; onPress: () => void };

// Simple bottom list for picking one option (move to category, set date).
export function Sheet({ title, options, onClose }: { title: string; options: SheetOption[]; onClose: () => void }) {
  const c = useColors();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' }} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={{ backgroundColor: c.surface, maxHeight: '70%', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }}>
          <Text style={[type.label, { color: c.muted, padding: space.screen, paddingBottom: space.sm }]}>{title}</Text>
          <ScrollView>
            {options.map((o) => (
              <Pressable
                key={o.label}
                onPress={o.onPress}
                accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: space.screen, gap: space.md }}
              >
                <MaterialCommunityIcons name={o.icon as any} size={22} color={c.text} />
                <Text style={[type.body, { color: c.text }]}>{o.label}</Text>
              </Pressable>
            ))}
            <View style={{ height: space.lg }} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
