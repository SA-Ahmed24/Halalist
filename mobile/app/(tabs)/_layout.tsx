import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, BorderRadius } from '../../constants/theme';
import { HomeIcon, SparkleIcon, ChatIcon, GroupIcon, ProfileIcon } from '../../components/ui/Icons';

export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 12,
          left: 16,
          right: 16,
          backgroundColor: colors.tabBar,
          borderRadius: BorderRadius.xl,
          borderWidth: 1,
          borderColor: colors.tabBarBorder,
          borderTopWidth: 1,
          borderTopColor: colors.tabBarBorder,
          height: 64,
          paddingBottom: 0,
          paddingTop: 0,
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
            },
            android: {
              elevation: 12,
            },
          }),
        },
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarShowLabel: false,
        tabBarItemStyle: {
          paddingVertical: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconWrap, focused && { backgroundColor: colors.glowPrimary }]}>
              <HomeIcon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              {focused && <View style={[styles.activeDot, { backgroundColor: colors.tabActive }]} />}
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="quick-pick"
        options={{
          title: 'Quick Pick',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconWrap, focused && { backgroundColor: colors.glowPrimary }]}>
              <SparkleIcon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              {focused && <View style={[styles.activeDot, { backgroundColor: colors.tabActive }]} />}
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="social"
        options={{
          title: 'Social',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconWrap, focused && { backgroundColor: colors.glowPrimary }]}>
              <ChatIcon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              {focused && <View style={[styles.activeDot, { backgroundColor: colors.tabActive }]} />}
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="groups"
        options={{
          title: 'Groups',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconWrap, focused && { backgroundColor: colors.glowPrimary }]}>
              <GroupIcon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              {focused && <View style={[styles.activeDot, { backgroundColor: colors.tabActive }]} />}
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconWrap, focused && { backgroundColor: colors.glowPrimary }]}>
              <ProfileIcon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              {focused && <View style={[styles.activeDot, { backgroundColor: colors.tabActive }]} />}
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
});
