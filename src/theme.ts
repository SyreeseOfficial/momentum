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
export const space = { xs: 4, sm: 8, md: 16, lg: 24 };
export const font = { body: 16, small: 13, title: 22 };

import { useColorScheme } from 'react-native';
// Step 5 will read the Theme setting here; for now it follows the phone.
export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light);
