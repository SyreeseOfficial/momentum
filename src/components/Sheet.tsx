import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { font, space, useColors } from '../theme';

export type SheetOption = { label: string; icon: string; onPress: () => void };

// Simple bottom list for picking one option (move to category, set date).
export function Sheet({ title, options, onClose }: { title: string; options: SheetOption[]; onClose: () => void }) {
  const c = useColors();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={{ backgroundColor: c.bg, maxHeight: '70%', borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
          <Text style={{ color: c.muted, fontSize: font.small, fontWeight: '700', padding: space.md }}>{title}</Text>
          <ScrollView>
            {options.map((o) => (
              <Pressable
                key={o.label}
                onPress={o.onPress}
                accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', padding: space.md, gap: space.md }}
              >
                <MaterialCommunityIcons name={o.icon as any} size={22} color={c.text} />
                <Text style={{ color: c.text, fontSize: font.body }}>{o.label}</Text>
              </Pressable>
            ))}
            <View style={{ height: space.lg }} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
