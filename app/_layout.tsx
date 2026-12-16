import '../src/interactionManagerShim';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StoreProvider } from '../src/store/StoreProvider';
import { useColors } from '../src/theme';

function Screens() {
  const c = useColors();
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.text,
          headerShadowVisible: false,
          headerTitleStyle: { fontSize: 20, fontWeight: '600' },
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Momentum' }} />
        <Stack.Screen name="create" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="categories" options={{ title: 'Manage categories' }} />
        <Stack.Screen name="category-edit" options={{ title: 'Category' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StoreProvider>
        <Screens />
      </StoreProvider>
    </GestureHandlerRootView>
  );
}
