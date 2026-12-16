import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { space, type, useColors } from '../theme';

// Centered empty state: one quiet icon over the message. The + button is the action.
export function EmptyState({ icon, message }: { icon: string; message: string }) {
  const c = useColors();
  return (
    <View style={{ alignItems: 'center', paddingTop: space.xl * 2, paddingHorizontal: space.xl, gap: space.md }}>
      <MaterialCommunityIcons name={icon as any} size={48} color={c.border} />
      <Text style={[type.body, { color: c.muted, textAlign: 'center' }]}>{message}</Text>
    </View>
  );
}
