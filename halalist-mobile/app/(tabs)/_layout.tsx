import { Tabs } from 'expo-router';
import { Text, Platform, View, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { colors } from '../../utils/colors';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 70 + (Platform.OS === 'ios' ? insets.bottom : 0),
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 10,
          paddingTop: 8,
          shadowColor: colors.black,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 10,
          position: 'relative',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600' as const,
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginTop: 0,
        },
        tabBarShowLabel: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: 24, color: focused ? colors.primary : colors.textSecondary }}>🏠</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: 24, color: focused ? colors.primary : colors.textSecondary }}>🔍</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="quick-pick"
        options={{
          title: '',
          tabBarIcon: ({ color, focused }) => {
            const isActive = pathname?.includes('quick-pick');
            return (
              <View style={styles.quickPickButton}>
                <View style={[styles.quickPickCircle, { backgroundColor: colors.accent }]}>
                  <Text style={styles.quickPickIcon}>⚡</Text>
                </View>
              </View>
            );
          },
          tabBarActiveTintColor: colors.accent,
          tabBarLabel: 'Quick Pick',
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600' as const,
            marginTop: 0,
            marginBottom: 4,
          },
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          title: 'Friends',
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: 24, color: focused ? colors.primary : colors.textSecondary }}>👥</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: 24, color: focused ? colors.primary : colors.textSecondary }}>👤</Text>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  quickPickButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -25, // Lift it above the tab bar
  },
  quickPickCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 4,
    borderColor: colors.white,
  },
  quickPickIcon: {
    fontSize: 26,
    color: colors.secondary,
    fontWeight: '900',
  },
});
