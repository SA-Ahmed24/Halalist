import { Stack } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function DashboardLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: Colors.secondary,
        },
        headerTintColor: Colors.surface,
        headerTitleStyle: {
          fontWeight: '600',
        },
        headerShadowVisible: true,
      }}
    >
      <Stack.Screen
        name="login"
        options={{
          title: 'Owner Login',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="index"
        options={{
          title: 'Dashboard',
          headerShown: true,
        }}
      />
    </Stack>
  );
}
