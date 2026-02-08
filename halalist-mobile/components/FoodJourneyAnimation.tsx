/**
 * Food Journey Animation
 * Animated path showing food discovery journey
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors } from '../utils/colors';

const { width } = Dimensions.get('window');

const FOOD_STEPS = [
  { icon: '🍕', label: 'Taste', delay: 0 },
  { icon: '🍔', label: 'Discover', delay: 200 },
  { icon: '🍜', label: 'Enjoy', delay: 400 },
  { icon: '🎉', label: 'Love', delay: 600 },
];

interface FoodJourneyAnimationProps {
  onComplete?: () => void;
}

export default function FoodJourneyAnimation({ onComplete }: FoodJourneyAnimationProps) {
  const animations = useRef(
    FOOD_STEPS.map(() => ({
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(20),
    }))
  ).current;

  const pathAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate path first
    Animated.timing(pathAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: false,
    }).start();

    // Then animate each food icon
    const iconAnimations = animations.map((anim, index) => {
      return Animated.sequence([
        Animated.delay(FOOD_STEPS[index].delay),
        Animated.parallel([
          Animated.spring(anim.scale, {
            toValue: 1,
            tension: 50,
            friction: 6,
            useNativeDriver: true,
          }),
          Animated.timing(anim.opacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.spring(anim.translateY, {
            toValue: 0,
            tension: 50,
            friction: 6,
            useNativeDriver: true,
          }),
        ]),
      ]);
    });

    Animated.parallel(iconAnimations).start(() => {
      if (onComplete) {
        setTimeout(onComplete, 500);
      }
    });
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.pathContainer}>
        {/* Animated path line */}
        <Animated.View
          style={[
            styles.pathLine,
            {
              width: pathAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>

      {/* Food icons along the path */}
      <View style={styles.iconsContainer}>
        {FOOD_STEPS.map((step, index) => {
          const anim = animations[index];
          return (
            <Animated.View
              key={index}
              style={[
                styles.iconWrapper,
                {
                  transform: [
                    { scale: anim.scale },
                    { translateY: anim.translateY },
                  ],
                  opacity: anim.opacity,
                },
              ]}
            >
              <View style={styles.iconCircle}>
                <Text style={styles.iconEmoji}>{step.icon}</Text>
              </View>
              <Text style={styles.iconLabel}>{step.label}</Text>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 120,
    width: '100%',
    marginVertical: 20,
    position: 'relative',
  },
  pathContainer: {
    position: 'absolute',
    top: 30,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  pathLine: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  iconsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 10,
  },
  iconWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  iconEmoji: {
    fontSize: 28,
  },
  iconLabel: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});

