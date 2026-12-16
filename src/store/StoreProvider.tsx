import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import { createContext, ReactNode, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { Appearance, AppState } from 'react-native';
import { setHaptics } from '../haptics';
import { parseData, sampleData } from './data';
import { Action, reducer } from './reducer';
import { AppData, emptyData } from './types';

const KEY = 'momentum:data';
const BACKUP = 'momentum:data:unreadable';

SplashScreen.preventAutoHideAsync();

export type Notice = 'readFailed' | 'unreadable' | null;
const Ctx = createContext<{ data: AppData; dispatch: (a: Action) => void; notice: Notice; dismissNotice: () => void }>(null as any);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, emptyData);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const canSave = useRef(false);
  const latest = useRef(data);
  latest.current = data;

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        const parsed = parseData(raw);
        if (parsed) dispatch({ type: 'load', data: parsed });
        else if (!raw) dispatch({ type: 'load', data: sampleData() }); // first run: one sample todo that teaches the gestures
        else {
          await AsyncStorage.setItem(BACKUP, raw); // keep unreadable data, start empty
          setNotice('unreadable');
        }
        canSave.current = true;
      } catch {
        // read failed: run empty but never overwrite what is on disk
        setNotice('readFailed');
      }
      setLoaded(true);
      SplashScreen.hideAsync();
    })();
  }, []);

  // Theme setting: force light/dark, or 'unspecified' = follow the phone. Everything else reads the scheme.
  useEffect(() => {
    Appearance.setColorScheme(data.settings.theme === 'system' ? 'unspecified' : data.settings.theme);
  }, [data.settings.theme]);

  useEffect(() => setHaptics(data.settings.haptics), [data.settings.haptics]);

  // Auto-delete completed: on launch, when the setting changes, and when the app comes back.
  useEffect(() => {
    if (loaded) dispatch({ type: 'autoDelete', now: Date.now() });
  }, [loaded, data.settings.autoDeleteDays]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && dispatch({ type: 'autoDelete', now: Date.now() }));
    return () => sub.remove();
  }, []);

  const save = () =>
    canSave.current ? AsyncStorage.setItem(KEY, JSON.stringify(latest.current)).catch(() => {}) : undefined;

  // Short delay so rapid changes batch into one write.
  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(save, 300);
    return () => clearTimeout(id);
  }, [data, loaded]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && save());
    return () => sub.remove();
  }, []);

  if (!loaded) return null;
  return <Ctx.Provider value={{ data, dispatch, notice, dismissNotice: () => setNotice(null) }}>{children}</Ctx.Provider>;
}
