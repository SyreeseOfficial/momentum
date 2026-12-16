import { router } from 'expo-router';
import { useState } from 'react';
import { s } from '../strings';
import { IconButton } from './Header';
import { Sheet } from './Sheet';

// Hamburger menu for the header: Calendar, Review, History, categories, Trash, Settings.
export function MenuButton() {
  const [open, setOpen] = useState(false);
  const go = (path: '/categories' | '/settings' | '/calendar' | '/review' | '/history' | '/trash') => () => {
    setOpen(false);
    router.push(path);
  };
  return (
    <>
      <IconButton icon="menu" label={s.label.menu} onPress={() => setOpen(true)} />
      {open && (
        <Sheet
          title={s.label.menu}
          onClose={() => setOpen(false)}
          options={[
            { label: s.label.calendar, icon: 'calendar-month-outline', onPress: go('/calendar') },
            { label: s.label.review, icon: 'clipboard-check-outline', onPress: go('/review') },
            { label: s.label.history, icon: 'history', onPress: go('/history') },
            { label: s.label.manageCategories, icon: 'folder-outline', onPress: go('/categories') },
            { label: s.label.trash, icon: 'trash-can-outline', onPress: go('/trash') },
            { label: s.label.settings, icon: 'cog-outline', onPress: go('/settings') },
          ]}
        />
      )}
    </>
  );
}
