// ALL colors, type and spacing live here (spec: restyling must be cheap).
// One warm-neutral ramp. The accent is chosen in Settings and merged in by useColors.
// accent = fills (FAB, selected chips), onAccent = content on those fills,
// accentText = accent used as text or icon on bg (darker in light mode for contrast).
const neutral = {
  light: { bg: '#FAF8F4', surface: '#F1EEE7', text: '#1C1A17', muted: '#6F6A62', border: '#E6E2DA', danger: '#D92D20', onDanger: '#FFFFFF', scrim: '#00000066', pressed: '#1C1A1717' },
  dark: { bg: '#141311', surface: '#211F1C', text: '#F2EFE9', muted: '#A39E94', border: '#2E2B27', danger: '#FF6B60', onDanger: '#141311', scrim: '#000000AA', pressed: '#F2EFE91F' },
};
// AMOLED: dark mode on pure black. Surfaces stay just above it so rows still read as rows.
const amoled = { bg: '#000000', surface: '#111111', border: '#222222' };
type Accent = { accent: string; onAccent: string; accentText: string };
export const ACCENTS: Record<AccentName, { light: Accent; dark: Accent }> = {
  amber: {
    light: { accent: '#F59E0B', onAccent: '#1C1A17', accentText: '#B45309' },
    dark: { accent: '#FBBF24', onAccent: '#1C1A17', accentText: '#FBBF24' },
  },
  blue: {
    light: { accent: '#2563EB', onAccent: '#FFFFFF', accentText: '#1D4ED8' },
    dark: { accent: '#7AA7FF', onAccent: '#0B1220', accentText: '#7AA7FF' },
  },
  green: {
    light: { accent: '#15803D', onAccent: '#FFFFFF', accentText: '#15803D' },
    dark: { accent: '#4ADE80', onAccent: '#0B1A10', accentText: '#4ADE80' },
  },
  rose: {
    light: { accent: '#E11D48', onAccent: '#FFFFFF', accentText: '#BE123C' },
    dark: { accent: '#FB7185', onAccent: '#1F0A0E', accentText: '#FB7185' },
  },
  graphite: {
    light: { accent: '#1C1A17', onAccent: '#FAF8F4', accentText: '#1C1A17' },
    dark: { accent: '#F2EFE9', onAccent: '#141311', accentText: '#F2EFE9' },
  },
};
export type Colors = typeof neutral.light & Accent;

// 4/8pt grid. `screen` is the one horizontal page padding, used everywhere.
export const space = { xs: 4, sm: 8, cozy: 12, md: 16, screen: 20, lg: 24, xl: 32 };
// Type scale. System font, hierarchy from size + weight. Pair with a color: [type.body, { color }].
export const type = {
  // Big screen title in the header.
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.5, includeFontPadding: false },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  input: { fontSize: 18, lineHeight: 26, fontWeight: '400', includeFontPadding: false },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400', includeFontPadding: false },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '600', includeFontPadding: false },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500', includeFontPadding: false },
  // Section headings above groups of rows.
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', includeFontPadding: false },
} as const satisfies Record<string, TextStyle>;
// One radius scale, by role: sm = inputs and icon cells, md = buttons and toasts, lg = sheets, pill = chips and FAB.
export const radius = { sm: 8, md: 12, lg: 20, pill: 999 };
// Android elevation levels (the app is Android only, so no iOS shadow props).
export const lift = { low: 2, high: 6 };

import { useMemo } from 'react';
import { TextStyle, useColorScheme } from 'react-native';
import { useStore } from './store/StoreProvider';
import { AccentName } from './store/types';

// Theme setting is applied in StoreProvider via Appearance, so the scheme here is already final.
export const useColors = (): Colors => {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const { accent: name, amoled: black } = useStore().data.settings;
  // Unknown saved value falls back to amber.
  return useMemo(
    () => ({ ...neutral[scheme], ...(black && scheme === 'dark' ? amoled : {}), ...(ACCENTS[name] ?? ACCENTS.amber)[scheme] }),
    [scheme, name, black],
  );
};
