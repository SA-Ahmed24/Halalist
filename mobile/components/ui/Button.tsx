import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  TouchableOpacityProps,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends TouchableOpacityProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

const Button = React.forwardRef<any, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      onPress,
      children,
      style,
      ...props
    },
    ref
  ) => {
    const { colors } = useTheme();
    const isDisabled = disabled || loading;

    const containerStyle: ViewStyle = {
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
      opacity: isDisabled ? 0.6 : 1,
    };

    const textStyle: TextStyle = {
      fontFamily: 'Outfit-SemiBold',
      color: variant === 'primary' ? colors.textInverse :
             variant === 'secondary' ? colors.primary :
             colors.primary,
    };

    // Apply size-specific styles
    if (size === 'sm') {
      containerStyle.paddingVertical = 8;
      containerStyle.paddingHorizontal = 12;
      containerStyle.minHeight = 40;
      textStyle.fontSize = 14;
    } else if (size === 'md') {
      containerStyle.paddingVertical = 12;
      containerStyle.paddingHorizontal = 16;
      containerStyle.minHeight = 48;
      textStyle.fontSize = 16;
    } else if (size === 'lg') {
      containerStyle.paddingVertical = 16;
      containerStyle.paddingHorizontal = 20;
      containerStyle.minHeight = 56;
      textStyle.fontSize = 18;
    }

    if (variant === 'primary') {
      return (
        <LinearGradient
          colors={[colors.gradient1, colors.gradient2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[containerStyle, style, { borderRadius: 16 }]}
        >
          <TouchableOpacity
            ref={ref}
            style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
            onPress={onPress}
            disabled={isDisabled}
            activeOpacity={0.8}
            {...props}
          >
            {loading ? (
              <ActivityIndicator color={colors.textInverse} size="small" />
            ) : (
              <Text style={textStyle}>{children}</Text>
            )}
          </TouchableOpacity>
        </LinearGradient>
      );
    }

    if (variant === 'secondary') {
      return (
        <TouchableOpacity
          ref={ref}
          style={[
            containerStyle,
            style,
            {
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderColor: colors.surfaceBorder,
            },
          ]}
          onPress={onPress}
          disabled={isDisabled}
          activeOpacity={0.8}
          {...props}
        >
          {loading ? (
            <ActivityIndicator color={colors.primary} size="small" />
          ) : (
            <Text style={textStyle}>{children}</Text>
          )}
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        ref={ref}
        style={[containerStyle, style, { backgroundColor: 'transparent' }]}
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.8}
        {...props}
      >
        {loading ? (
          <ActivityIndicator color={colors.primary} size="small" />
        ) : (
          <Text style={textStyle}>{children}</Text>
        )}
      </TouchableOpacity>
    );
  }
);

Button.displayName = 'Button';

export default Button;
