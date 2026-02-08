/**
 * Food Animation Component
 * Animated food icons floating in background
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors } from '../utils/colors';

const { width, height } = Dimensions.get('window');

const FOOD_ICONS = ['🍕', '🍔', '🍜', '🌮', '🍛', '🥘', '🍗', '🥙', '🍝', '🍱'];

interface FoodAnimationProps {
  count?: number;
  size?: number;
}

export default function FoodAnimation({ count = 8, size = 40 }: FoodAnimationProps) {
  const animations = useRef(
    FOOD_ICONS.slice(0, count).map(() => ({
      translateY: new Animated.Value(Math.random() * height),
      translateX: new Animated.Value(Math.random() * width),
      opacity: new Animated.Value(0.1 + Math.random() * 0.2),
      scale: new Animated.Value(0.8 + Math.random() * 0.4),
    }))
  ).current;

  useEffect(() => {
    const animateAll = animations.map((anim, index) => {
      return Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(anim.translateY, {
              toValue: Math.random() * height,
              duration: 15000 + Math.random() * 10000,
              useNativeDriver: true,
            }),
            Animated.timing(anim.translateY, {
              toValue: Math.random() * height,
              duration: 15000 + Math.random() * 10000,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(anim.translateX, {
              toValue: Math.random() * width,
              duration: 12000 + Math.random() * 8000,
              useNativeDriver: true,
            }),
            Animated.timing(anim.translateX, {
              toValue: Math.random() * width,
              duration: 12000 + Math.random() * 8000,
              useNativeDriver: true,
            }),
          ]),
          Animated.loop(
            Animated.sequence([
              Animated.timing(anim.scale, {
                toValue: 1.2,
                duration: 2000 + Math.random() * 2000,
                useNativeDriver: true,
              }),
              Animated.timing(anim.scale, {
                toValue: 0.8,
                duration: 2000 + Math.random() * 2000,
                useNativeDriver: true,
              }),
            ])
          ),
        ])
      );
    });

    animateAll.forEach(anim => anim.start());
  }, []);

  return (
    <View style={styles.container} pointerEvents="none">
      {animations.map((anim, index) => (
        <Animated.View
          key={index}
          style={[
            styles.foodIcon,
            {
              transform: [
                { translateX: anim.translateX },
                { translateY: anim.translateY },
                { scale: anim.scale },
              ],
              opacity: anim.opacity,
            },
          ]}
        >
          <Text style={[styles.iconText, { fontSize: size }]}>
            {FOOD_ICONS[index % FOOD_ICONS.length]}
          </Text>
        </Animated.View>
      ))}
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
    overflow: 'hidden',
  },
  foodIcon: {
    position: 'absolute',
  },
  iconText: {
    textAlign: 'center',
  },
});

