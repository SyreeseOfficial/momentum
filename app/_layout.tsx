import '../src/interactionManagerShim';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StoreProvider } from '../src/store/StoreProvider';

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StoreProvider>
        <Stack>
          <Stack.Screen name="index" options={{ title: 'Momentum' }} />
          <Stack.Screen name="create" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="categories" options={{ title: 'Manage categories' }} />
          <Stack.Screen name="category-edit" options={{ title: 'Category' }} />
        </Stack>
      </StoreProvider>
    </GestureHandlerRootView>
  );
}
