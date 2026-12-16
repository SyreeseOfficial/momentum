import { Stack } from 'expo-router';
import { View } from 'react-native';
import { s } from '../src/strings';

export default function Main() {
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: s.appName }} />
    </View>
  );
}
