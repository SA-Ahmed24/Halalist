/**
 * Celebration Animation Component
 * Confetti/celebration effect for successful actions
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors } from '../utils/colors';

const { width } = Dimensions.get('window');
const CONFETTI_COLORS = ['#10B981', '#FBBF24', '#3B82F6', '#EF4444', '#8B5CF6'];
const CONFETTI_ICONS = ['🎉', '✨', '🌟', '💫', '⭐'];

interface CelebrationAnimationProps {
  visible: boolean;
  onComplete?: () => void;
}

export default function CelebrationAnimation({ visible, onComplete }: CelebrationAnimationProps) {
  const particles = useRef(
    Array.from({ length: 30 }, (_, i) => ({
      translateY: new Animated.Value(-50),
      translateX: new Animated.Value(width / 2),
      opacity: new Animated.Value(0),
      rotate: new Animated.Value(0),
      scale: new Animated.Value(0),
      delay: i * 50,
    }))
  ).current;

  useEffect(() => {
    if (visible) {
      particles.forEach((particle, index) => {
        const randomX = Math.random() * width;
        const randomRotation = Math.random() * 720;
        
        Animated.parallel([
          Animated.sequence([
            Animated.delay(particle.delay),
            Animated.parallel([
              Animated.timing(particle.opacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
              }),
              Animated.spring(particle.scale, {
                toValue: 1,
                tension: 50,
                friction: 3,
                useNativeDriver: true,
              }),
            ]),
            Animated.parallel([
              Animated.timing(particle.translateY, {
                toValue: 600,
                duration: 2000,
                useNativeDriver: true,
              }),
              Animated.timing(particle.translateX, {
                toValue: randomX,
                duration: 2000,
                useNativeDriver: true,
              }),
              Animated.timing(particle.rotate, {
                toValue: randomRotation,
                duration: 2000,
                useNativeDriver: true,
              }),
              Animated.timing(particle.opacity, {
                toValue: 0,
                duration: 1500,
                delay: 500,
                useNativeDriver: true,
              }),
            ]),
          ]),
        ]).start(() => {
          if (index === particles.length - 1 && onComplete) {
            onComplete();
          }
        });
      });
    } else {
      particles.forEach(particle => {
        particle.translateY.setValue(-50);
        particle.translateX.setValue(width / 2);
        particle.opacity.setValue(0);
        particle.rotate.setValue(0);
        particle.scale.setValue(0);
      });
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {particles.map((particle, index) => {
        const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
        const icon = CONFETTI_ICONS[index % CONFETTI_ICONS.length];
        const rotation = particle.rotate.interpolate({
          inputRange: [0, 360],
          outputRange: ['0deg', '360deg'],
        });

        return (
          <Animated.View
            key={index}
            style={[
              styles.particle,
              {
                transform: [
                  { translateX: particle.translateX },
                  { translateY: particle.translateY },
                  { rotate: rotation },
                  { scale: particle.scale },
                ],
                opacity: particle.opacity,
              },
            ]}
          >
            <Text style={styles.particleIcon}>{icon}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  particle: {
    position: 'absolute',
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  particleIcon: {
    fontSize: 24,
  },
});

