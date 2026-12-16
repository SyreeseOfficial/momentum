// ALL colors, fonts and spacing live here (spec: restyling must be cheap).
export const light = {
  bg: '#ffffff',
  text: '#111111',
  muted: '#777777',
  border: '#dddddd',
  accent: '#2563eb',
  danger: '#d92d20',
};
export type Colors = typeof light;
export const dark: Colors = {
  bg: '#121212',
  text: '#f2f2f2',
  muted: '#9a9a9a',
  border: '#333333',
  accent: '#6ea0ff',
  danger: '#ff6b60',
};
// 4/8pt grid. `screen` is the one horizontal page padding, used everywhere.
export const space = { xs: 4, sm: 8, cozy: 12, md: 16, screen: 20, lg: 24, xl: 32 };
// Kept for older call sites; new code uses `type`.
export const font = { body: 16, small: 13, title: 22 };
// Type scale. System font, hierarchy from size + weight. Pair with a color: [type.body, { color }].
export const type = {
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  input: { fontSize: 18, lineHeight: 26, fontWeight: '400', includeFontPadding: false },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400', includeFontPadding: false },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '600', includeFontPadding: false },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500', includeFontPadding: false },
  // Section headings above groups of rows.
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, includeFontPadding: false },
} as const satisfies Record<string, TextStyle>;
// One radius scale, by role: sm = inputs and icon cells, md = buttons and toasts, lg = sheets, pill = chips and FAB.
export const radius = { sm: 8, md: 12, lg: 20, pill: 999 };
// Android elevation levels (the app is Android only, so no iOS shadow props).
export const lift = { low: 2, high: 6 };

import { TextStyle, useColorScheme } from 'react-native';
// Step 5 will read the Theme setting here; for now it follows the phone.
export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light);
