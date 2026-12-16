import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { s } from '../strings';
import { useColors } from '../theme';
import { Sheet } from './Sheet';

// Hamburger menu for the header: Manage categories, Settings.
export function MenuButton() {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const go = (path: '/categories' | '/settings') => () => {
    setOpen(false);
    router.push(path);
  };
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={s.label.menu} hitSlop={8}>
        <MaterialCommunityIcons name="menu" size={26} color={c.text} />
      </Pressable>
      {open && (
        <Sheet
          title={s.label.menu}
          onClose={() => setOpen(false)}
          options={[
            { label: s.label.manageCategories, icon: 'folder-outline', onPress: go('/categories') },
            { label: s.label.settings, icon: 'cog-outline', onPress: go('/settings') },
          ]}
        />
      )}
    </>
  );
}
