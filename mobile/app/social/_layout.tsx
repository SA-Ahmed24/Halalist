import { Stack } from 'expo-router';
import { Colors, Fonts } from '../../constants/theme';

export default function SocialLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerShadowVisible: true,
        headerStyle: {
          backgroundColor: Colors.background,
        },
        headerTintColor: Colors.text,
        headerTitleStyle: {
          fontFamily: Fonts.outfit.bold,
          fontSize: 18,
        },
        contentStyle: {
          backgroundColor: Colors.background,
        },
      }}
    >
      <Stack.Screen
        name="create-taste-card"
        options={{
          title: 'Share Your Experience',
        }}
      />
      <Stack.Screen
        name="friends"
        options={{
          title: 'Friends',
        }}
      />
    </Stack>
  );
}
