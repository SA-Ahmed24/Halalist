import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  variant?: 'default' | 'small';
  style?: ViewStyle;
}

const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  variant = 'default',
  style,
}) => {
  const { colors } = useTheme();

  const baseContainerStyle: ViewStyle = {
    borderRadius: 24,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  };

  const sizeStyle: ViewStyle =
    variant === 'small'
      ? {
          paddingVertical: 8,
          paddingHorizontal: 12,
          minHeight: 36,
        }
      : {
          paddingVertical: 12,
          paddingHorizontal: 16,
          minHeight: 44,
        };

  const textStyle: TextStyle = {
    fontFamily: 'DMSans-SemiBold',
    textAlign: 'center',
    color: selected ? colors.textInverse : colors.text,
    fontSize: variant === 'small' ? 12 : 14,
  };

  if (selected) {
    return (
      <LinearGradient
        colors={[colors.gradient1, colors.gradient2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          baseContainerStyle,
          sizeStyle,
          style,
          {
            borderRadius: 24,
            borderColor: colors.gradient1,
            shadowColor: colors.glowPrimary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 5,
          },
        ]}
      >
        <TouchableOpacity
          onPress={onPress}
          activeOpacity={0.7}
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        >
          <Text style={textStyle}>{label}</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  return (
    <TouchableOpacity
      style={[
        baseContainerStyle,
        sizeStyle,
        style,
        {
          backgroundColor: colors.surface,
          borderColor: colors.surfaceBorder,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={textStyle}>{label}</Text>
    </TouchableOpacity>
  );
};

export default Chip;
