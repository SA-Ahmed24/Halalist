/**
 * ActionButton Component
 * Reusable button with multiple variants, sizes, and states
 * Supports loading, disabled, and icon display
 */

import React, { useRef } from 'react';
import {
  View,
  Pressable,
  Text,
  ActivityIndicator,
  Animated,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { fontSize, fontWeight, spacing } from '../utils/theme';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ActionButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  style?: ViewStyle;
}

const BUTTON_SIZES = {
  sm: {
    height: 36,
    fontSize: fontSize.sm,
    paddingHorizontal: spacing.md,
  },
  md: {
    height: 44,
    fontSize: fontSize.md,
    paddingHorizontal: spacing.lg,
  },
  lg: {
    height: 52,
    fontSize: fontSize.lg,
    paddingHorizontal: spacing.xl,
  },
} as const;

const BUTTON_VARIANTS = {
  primary: {
    backgroundColor: colors.primary,
    borderColor: 'transparent',
    borderWidth: 0,
    textColor: colors.white,
  },
  secondary: {
    backgroundColor: colors.secondary,
    borderColor: 'transparent',
    borderWidth: 0,
    textColor: colors.white,
  },
  outline: {
    backgroundColor: 'transparent',
    borderColor: colors.primary,
    borderWidth: 1.5,
    textColor: colors.primary,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
    textColor: colors.primary,
  },
} as const;

export default function ActionButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
  style,
}: ActionButtonProps) {
  const scaleValue = useRef(new Animated.Value(1)).current;
  const variantStyles = BUTTON_VARIANTS[variant];
  const sizeStyles = BUTTON_SIZES[size];
  const isDisabled = disabled || loading;

  const handlePressIn = async () => {
    if (isDisabled) return;

    // Haptic feedback
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Scale animation
    Animated.spring(scaleValue, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 20,
      bounciness: 10,
    }).start();
  };

  const handlePressOut = () => {
    if (isDisabled) return;

    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 10,
    }).start();
  };

  const handlePress = () => {
    if (!isDisabled) {
      onPress();
    }
  };

  return (
    <Animated.View
      style={[
        {
          transform: [{ scale: scaleValue }],
          width: fullWidth ? '100%' : 'auto',
        },
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        style={[
          styles.button,
          {
            height: sizeStyles.height,
            paddingHorizontal: sizeStyles.paddingHorizontal,
            backgroundColor: variantStyles.backgroundColor,
            borderColor: variantStyles.borderColor,
            borderWidth: variantStyles.borderWidth,
            opacity: isDisabled ? 0.5 : 1,
            width: fullWidth ? '100%' : 'auto',
          },
          style,
        ]}
      >
        <View style={styles.content}>
          {icon && !loading && (
            <View style={styles.iconContainer}>
              {icon}
            </View>
          )}
          {loading && (
            <View style={styles.loaderContainer}>
              <ActivityIndicator
                size="small"
                color={variantStyles.textColor}
              />
            </View>
          )}
          <Text
            style={[
              styles.text,
              {
                fontSize: sizeStyles.fontSize,
                color: variantStyles.textColor,
                marginLeft: (icon || loading) ? spacing.sm : 0,
              },
            ]}
          >
            {title}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontWeight: fontWeight.semibold,
  },
  iconContainer: {
    marginRight: spacing.xs,
  },
  loaderContainer: {
    marginRight: spacing.sm,
  },
});
