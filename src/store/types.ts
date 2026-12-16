export type Todo = {
  id: string;
  text: string;
  notes?: string; // edit screen only; missing in older saves
  categoryId: string; // 'inbox' or a category id
  date: string | null; // 'YYYY-MM-DD', local time
  time: string | null; // 'HH:mm'
  important: boolean;
  completed: boolean;
  completedAt: number | null;
  createdAt: number;
  order: number; // higher = nearer the top of its list
};

export type Category = { id: string; name: string; icon: string | null };

export const ACCENT_NAMES = ['amber', 'blue', 'green', 'rose', 'graphite'] as const;
export type AccentName = (typeof ACCENT_NAMES)[number];

export type WeekStart = 'system' | 0 | 1 | 6; // 0 = Sunday

export type Settings = {
  theme: 'light' | 'dark' | 'system';
  accent: AccentName;
  showTabCounts: boolean;
  autoDeleteDays: null | 7 | 14 | 21 | 30;
  weekStart: WeekStart;
  timePresets: { morning: string; afternoon: string; evening: string }; // 'HH:mm'
  collapsed: string[]; // list sections the user folded; 'done' = the Completed row
};

export type AppData = { version: 1; todos: Todo[]; categories: Category[]; settings: Settings };

export const emptyData = (): AppData => ({
  version: 1,
  todos: [],
  categories: [],
  settings: {
    theme: 'system',
    accent: 'amber',
    showTabCounts: false,
    autoDeleteDays: null,
    weekStart: 'system',
    timePresets: { morning: '09:00', afternoon: '14:00', evening: '19:00' },
    collapsed: ['done'], // Completed starts folded, like the spec's single row
  },
});
