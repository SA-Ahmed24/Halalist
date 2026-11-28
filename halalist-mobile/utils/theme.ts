/**
 * Halalist Design System Theme
 * Comprehensive theme configuration for React Native + Expo
 */

import { colors } from './colors';

/**
 * Spacing Scale
 * Based on 4px unit for consistent padding and margins
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/**
 * Border Radius Scale
 * Progressive rounding for different component sizes
 */
export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

/**
 * Font Sizes
 * Typographic scale for hierarchy and readability
 */
export const fontSize = {
  xs: 11,
  sm: 13,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  xxxl: 28,
  display: 34,
} as const;

/**
 * Font Weights
 * React Native requires string values for fontWeight
 * Standard weight values from 400 (regular) to 900 (black)
 */
export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
  black: '900',
} as const;

/**
 * Shadows Configuration
 * Platform-specific shadows for iOS (shadowOffset, shadowOpacity, shadowRadius)
 * and Android (elevation)
 */
export const shadows = {
  sm: {
    // Small shadow - subtle elevation
    ios: {
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
    },
    android: {
      elevation: 2,
    },
  },
  md: {
    // Medium shadow - standard elevation for cards
    ios: {
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 6,
    },
    android: {
      elevation: 4,
    },
  },
  lg: {
    // Large shadow - prominent elevation for modals
    ios: {
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
    },
    android: {
      elevation: 8,
    },
  },
} as const;

/**
 * Animation Durations (in milliseconds)
 * Standard timing for consistent motion across the app
 */
export const animation = {
  fast: 150,    // Quick micro-interactions
  normal: 300,  // Standard animations
  slow: 500,    // Slower transitions for modals and major changes
} as const;

/**
 * Complete Theme Object
 * Combines all design tokens for easy access throughout the app
 */
export const theme = {
  colors,
  spacing,
  borderRadius,
  fontSize,
  fontWeight,
  shadows,
  animation,
} as const;

/**
 * Theme Type for TypeScript
 * Use this type for theme-aware component props
 */
export type Theme = typeof theme;

export default theme;
