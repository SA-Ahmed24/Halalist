import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function BillingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: Colors.background,
        },
      }}
    >
      <Stack.Screen name="scan-receipt" options={{ headerShown: false }} />
      <Stack.Screen name="split-bill" options={{ headerShown: false }} />
      <Stack.Screen name="balances" options={{ headerShown: false }} />
    </Stack>
  );
}
