import { Tabs } from 'expo-router';
import { Platform, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../utils/colors';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  const isQuickPickActive = pathname?.includes('quick-pick');

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#94A3B8', // Gray (#94A3B8)
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: '#E5E7EB',
          borderTopWidth: 0.5,
          height: 60 + (Platform.OS === 'ios' ? insets.bottom : 0),
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 8,
          paddingTop: 8,
          paddingHorizontal: 0,
          // Remove shadows for a cleaner look, or keep subtle elevation
          shadowColor: 'transparent',
          elevation: 0,
          position: 'relative',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500' as const,
          marginTop: 4,
          marginBottom: 0,
        },
        tabBarIconStyle: {
          marginTop: 0,
        },
        tabBarShowLabel: true,
      }}
    >
      {/* Home Tab */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />

      {/* Search Tab */}
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'search' : 'search-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />

      {/* Quick Pick Tab - Center with elevated button */}
      <Tabs.Screen
        name="quick-pick"
        options={{
          title: 'Quick Pick',
          tabBarIcon: ({ focused }) => (
            <View style={styles.quickPickContainer}>
              <View
                style={[
                  styles.quickPickCircle,
                  isQuickPickActive && styles.quickPickCircleActive,
                ]}
              >
                <Ionicons
                  name={isQuickPickActive ? 'flash' : 'flash-outline'}
                  size={28}
                  color={colors.white}
                />
              </View>
            </View>
          ),
          tabBarLabel: '',
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '500' as const,
            marginTop: 0,
            marginBottom: 0,
            display: 'none',
          },
        }}
      />

      {/* Friends Tab */}
      <Tabs.Screen
        name="friends"
        options={{
          title: 'Friends',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'people' : 'people-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />

      {/* Profile Tab */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  quickPickContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -30, // Elevate the button above the tab bar
  },
  quickPickCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary, // Emerald (#10B981)
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 12,
    borderWidth: 3,
    borderColor: colors.white,
  },
  quickPickCircleActive: {
    backgroundColor: '#059669', // Slightly darker emerald on active
    shadowOpacity: 0.5,
    elevation: 14,
  },
});
