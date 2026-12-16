export type Todo = {
  id: string;
  text: string;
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

export type Settings = {
  theme: 'light' | 'dark' | 'system';
  accent: AccentName;
  showTabCounts: boolean;
  autoDeleteDays: null | 7 | 14 | 21 | 30;
};

export type AppData = { version: 1; todos: Todo[]; categories: Category[]; settings: Settings };

export const emptyData = (): AppData => ({
  version: 1,
  todos: [],
  categories: [],
  settings: { theme: 'system', accent: 'amber', showTabCounts: false, autoDeleteDays: null },
});
