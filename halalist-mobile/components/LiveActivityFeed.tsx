/**
 * Live Activity Feed Component
 * Scrolling ticker showing social proof, FOMO, and Quick Pick usage
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors } from '../utils/colors';

const { width } = Dimensions.get('window');

interface ActivityItem {
  id: string;
  text: string;
  icon: string;
  color?: string;
}

const ACTIVITY_ITEMS: ActivityItem[] = [
  { id: '1', text: 'Sarah just found her perfect spot!', icon: '✨', color: colors.primary },
  { id: '2', text: '⚡ 12 people used Quick Pick today!', icon: '⚡', color: colors.accent },
  { id: '3', text: '💎 New gem discovered at Turkish Delight!', icon: '💎', color: '#FF6B9D' },
  { id: '4', text: '❤️ Date night success story!', icon: '❤️', color: '#E91E63' },
  { id: '5', text: '🔥 Trending: Pakistani cuisine is hot today!', icon: '🔥', color: '#FF5722' },
  { id: '6', text: '👥 3 friends are eating at Mediterranean Grill!', icon: '👥', color: colors.primary },
  { id: '7', text: '⚡ Quick Pick found a match in 2 seconds!', icon: '⚡', color: colors.accent },
  { id: '8', text: '🎉 50+ restaurants discovered this week!', icon: '🎉', color: '#4CAF50' },
];

export default function LiveActivityFeed() {
  const translateX = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // Start scroll animation
    const startScroll = () => {
      translateX.setValue(0);
      Animated.loop(
        Animated.timing(translateX, {
          toValue: -width * 2, // Scroll through 2 screen widths
          duration: 40000, // 40 seconds for smooth, slow scroll
          useNativeDriver: true,
        })
      ).start();
    };

    startScroll();
  }, []);

  // Duplicate items for seamless loop
  const duplicatedItems = [...ACTIVITY_ITEMS, ...ACTIVITY_ITEMS, ...ACTIVITY_ITEMS];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
        },
      ]}
    >
      <View style={styles.gradientLeft} />
      <View style={styles.scrollWrapper}>
        <Animated.View
          style={[
            styles.scrollContainer,
            {
              transform: [{ translateX }],
            },
          ]}
        >
          {duplicatedItems.map((item, index) => (
            <View key={`${item.id}-${index}`} style={styles.itemContainer}>
              <Text style={styles.icon}>{item.icon}</Text>
              <Text style={[styles.text, { color: item.color || colors.textPrimary }]}>
                {item.text}
              </Text>
            </View>
          ))}
        </Animated.View>
      </View>
      <View style={styles.gradientRight} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 50,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  scrollWrapper: {
    flex: 1,
    overflow: 'hidden',
  },
  scrollContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 40,
    paddingVertical: 12,
  },
  icon: {
    fontSize: 18,
    marginRight: 8,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  gradientLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    zIndex: 1,
  },
  gradientRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    zIndex: 1,
  },
});

