/**
 * Streak Badge Component
 * Shows Quick Pick usage streak with fire animation
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors } from '../utils/colors';

interface StreakBadgeProps {
  streak: number;
  size?: 'small' | 'medium' | 'large';
}

export default function StreakBadge({ streak, size = 'medium' }: StreakBadgeProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Continuous pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Subtle rotation
    Animated.loop(
      Animated.sequence([
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(rotateAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-5deg', '5deg'],
  });

  const sizeStyles = {
    small: { container: 40, fontSize: 16, emojiSize: 20 },
    medium: { container: 56, fontSize: 20, emojiSize: 28 },
    large: { container: 72, fontSize: 24, emojiSize: 36 },
  };

  const currentSize = sizeStyles[size];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          width: currentSize.container,
          height: currentSize.container,
          borderRadius: currentSize.container / 2,
          transform: [
            { scale: pulseAnim },
            { rotate: rotation },
          ],
        },
      ]}
    >
      <View style={styles.content}>
        <Text style={[styles.emoji, { fontSize: currentSize.emojiSize }]}>🔥</Text>
        <Text style={[styles.streakNumber, { fontSize: currentSize.fontSize }]}>
          {streak}
        </Text>
      </View>
      <Text style={styles.label}>Day Streak</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 3,
    borderColor: colors.white,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    marginBottom: -4,
  },
  streakNumber: {
    fontWeight: '900',
    color: colors.secondary,
    marginTop: -8,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.secondary,
    marginTop: 4,
    textAlign: 'center',
  },
});

