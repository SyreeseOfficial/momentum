import { AppData, emptyData } from './types';

// Returns null for anything that is not our saved format (corrupt, other version).
export function parseData(raw: string | null): AppData | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (d && d.version === 1 && Array.isArray(d.todos) && Array.isArray(d.categories)) {
      return { ...emptyData(), ...d, settings: { ...emptyData().settings, ...d.settings } };
    }
  } catch {}
  return null;
}
