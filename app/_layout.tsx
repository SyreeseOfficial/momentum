import '../src/interactionManagerShim';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { UndoProvider } from '../src/components/UndoHost';
import { useReminders } from '../src/notifications';
import { StoreProvider } from '../src/store/StoreProvider';
import { useColors } from '../src/theme';

function Screens() {
  const c = useColors();
  useReminders();
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="create" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StoreProvider>
        <UndoProvider>
          <Screens />
        </UndoProvider>
      </StoreProvider>
    </GestureHandlerRootView>
  );
}
