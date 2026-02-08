/**
 * Enhanced Mood Card Component
 * Interactive mood selection with Quick Pick integration
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '../utils/colors';

interface MoodCardProps {
  mood: string;
  icon: string;
  color: string;
  friendCount?: number;
  onPress: () => void;
  selected?: boolean;
}

export default function MoodCard({
  mood,
  icon,
  color,
  friendCount,
  onPress,
  selected = false,
}: MoodCardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (selected) {
      // Pulse animation when selected
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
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
    } else {
      pulseAnim.setValue(1);
    }
  }, [selected]);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // Bounce animation
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 0.95,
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
            { scale: scaleAnim },
            { scale: pulseAnim },
          ],
          backgroundColor: selected ? color : colors.white,
          borderColor: selected ? color : colors.border,
          borderWidth: selected ? 2 : 1.5,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.touchable}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <Text style={styles.icon}>{icon}</Text>
        <Text
          style={[
            styles.moodText,
            { color: selected ? colors.white : colors.textPrimary },
          ]}
        >
          {mood}
        </Text>
        {friendCount !== undefined && friendCount > 0 && (
          <Text
            style={[
              styles.friendCount,
              { color: selected ? colors.white : colors.textSecondary },
            ]}
          >
            {friendCount} friends
          </Text>
        )}
        {selected && (
          <View style={styles.quickPickBadge}>
            <Text style={styles.quickPickText}>Quick Pick</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 140,
    height: 160,
    borderRadius: 20,
    marginRight: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  touchable: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 40,
    marginBottom: 8,
  },
  moodText: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  friendCount: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 4,
  },
  quickPickBadge: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 12,
  },
  quickPickText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: 0.5,
  },
});

