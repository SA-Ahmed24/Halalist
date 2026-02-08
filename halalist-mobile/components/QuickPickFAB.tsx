/**
 * Quick Pick Floating Action Button
 * Prominent, animated button to drive Quick Pick usage
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '../utils/colors';

const { width } = Dimensions.get('window');

interface QuickPickFABProps {
  onPress: () => void;
  notificationCount?: number;
}

export default function QuickPickFAB({ onPress, notificationCount = 0 }: QuickPickFABProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Continuous pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Occasional bounce
    const bounceInterval = setInterval(() => {
      Animated.sequence([
        Animated.spring(bounceAnim, {
          toValue: -8,
          tension: 300,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(bounceAnim, {
          toValue: 0,
          tension: 300,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }, 5000);

    return () => clearInterval(bounceInterval);
  }, []);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Press animation
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 0.9,
        tension: 300,
        friction: 4,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 300,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    onPress();
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [
            { scale: pulseAnim },
            { translateY: bounceAnim },
            { scale: scaleAnim },
          ],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.button}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        <View style={styles.buttonContent}>
          <Text style={styles.icon}>⚡</Text>
          <Text style={styles.text}>Quick Pick</Text>
        </View>
        {notificationCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{notificationCount}</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 90, // Above tab bar
    right: 20,
    zIndex: 1000,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 30,
    paddingHorizontal: 24,
    paddingVertical: 16,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
    position: 'relative',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 24,
    marginRight: 8,
  },
  text: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.secondary,
    letterSpacing: 0.5,
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: colors.error,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: colors.white,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.white,
  },
});

