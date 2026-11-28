import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'default',
            gestureEnabled: true,
          }}
        >
          {/* Auth screens */}
          <Stack.Screen
            name="(auth)"
            options={{
              animation: 'default',
            }}
          />

          {/* Tabs screens */}
          <Stack.Screen
            name="(tabs)"
            options={{
              animation: 'none',
            }}
          />

          {/* Root index/home screen - handled by auth context */}
          <Stack.Screen
            name="index"
            options={{
              animation: 'none',
            }}
          />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
