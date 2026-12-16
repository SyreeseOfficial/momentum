import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { s } from '../strings';
import { radius, space, type, useColors } from '../theme';
import { MenuButton } from './MenuButton';
import { Press } from './Press';

// Round icon button used in every header.
export function IconButton({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 44, height: 44, borderRadius: radius.pill, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}
    >
      <MaterialCommunityIcons name={icon as any} size={24} color={c.text} />
    </Press>
  );
}

// One header for every screen: big title, optional subtitle, back button, actions, hamburger.
export function Header({ title, subtitle, back, right }: { title: string; subtitle?: string; back?: boolean; right?: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: insets.top + space.sm, paddingBottom: space.md, paddingHorizontal: space.screen }}>
      {back && <IconButton icon="arrow-left" label={s.label.back} onPress={() => router.back()} />}
      <View style={{ flex: 1 }}>
        <Text style={[type.display, { color: c.text }]} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={[type.caption, { color: c.muted }]}>{subtitle}</Text>}
      </View>
      {right}
      <MenuButton />
    </View>
  );
}
