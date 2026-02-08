/**
 * Personalized Insight Component
 * Shows data-driven insights and recommendations
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { colors } from '../utils/colors';

interface Insight {
  id: string;
  type: 'pattern' | 'suggestion' | 'achievement' | 'social';
  icon: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface PersonalizedInsightProps {
  insight: Insight;
}

export default function PersonalizedInsight({ insight }: PersonalizedInsightProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getTypeColor = () => {
    switch (insight.type) {
      case 'pattern':
        return colors.primary;
      case 'suggestion':
        return colors.accent;
      case 'achievement':
        return '#4CAF50';
      case 'social':
        return '#E91E63';
      default:
        return colors.primary;
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
          borderLeftColor: getTypeColor(),
        },
      ]}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.icon}>{insight.icon}</Text>
          <View style={styles.textContainer}>
            <Text style={styles.title}>{insight.title}</Text>
            <Text style={styles.message}>{insight.message}</Text>
          </View>
        </View>
        {insight.actionLabel && insight.onAction && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: getTypeColor() }]}
            onPress={insight.onAction}
            activeOpacity={0.8}
          >
            <Text style={styles.actionText}>{insight.actionLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderLeftWidth: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  icon: {
    fontSize: 32,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
});

