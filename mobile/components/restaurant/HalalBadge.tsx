import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { HalalType } from '../../types/restaurant';
import { HalalCheckIcon, CheckCircleIcon } from '../ui/Icons';

interface HalalBadgeProps {
  type: HalalType;
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
}

const HalalBadge: React.FC<HalalBadgeProps> = ({
  type,
  size = 'medium',
  style,
}) => {
  const { colors } = useTheme();

  const getBadgeConfig = (halalType: HalalType) => {
    switch (halalType) {
      case 'hand_slaughter':
        return {
          label: 'Hand Slaughter',
          backgroundColor: colors.successBg,
          borderColor: colors.successBorder,
          textColor: colors.successText,
          icon: 'hand',
        };
      case 'machine_slaughter':
        return {
          label: 'Machine Slaughter',
          backgroundColor: colors.accent,
          borderColor: colors.border,
          textColor: colors.text,
          icon: 'machine',
        };
      case 'certified':
        return {
          label: 'Halal Certified',
          backgroundColor: colors.successBg,
          borderColor: colors.successBorder,
          textColor: colors.successText,
          icon: 'certified',
        };
      case 'muslim_owned':
        return {
          label: 'Muslim Owned',
          backgroundColor: colors.primaryLight,
          borderColor: colors.border,
          textColor: colors.text,
          icon: 'owned',
        };
      default:
        return {
          label: 'Halal',
          backgroundColor: colors.successBg,
          borderColor: colors.successBorder,
          textColor: colors.successText,
          icon: 'default',
        };
    }
  };

  const config = getBadgeConfig(type);
  const iconSize = size === 'small' ? 12 : size === 'medium' ? 14 : 16;
  const textSize = size === 'small' ? 10 : size === 'medium' ? 12 : 14;
  const paddingHorizontal =
    size === 'small' ? 8 : size === 'medium' ? 12 : 16;
  const paddingVertical = size === 'small' ? 4 : size === 'medium' ? 6 : 8;

  return (
    <LinearGradient
      colors={[config.backgroundColor, config.backgroundColor]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 24,
          paddingHorizontal,
          paddingVertical,
          borderWidth: 1,
          borderColor: config.borderColor,
          shadowColor: colors.glowPrimary,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.15,
          shadowRadius: 4,
          elevation: 2,
        },
        style,
      ]}
    >
      <HalalCheckIcon size={iconSize} color={config.textColor} />
      <Text
        style={{
          fontSize: textSize,
          fontFamily: 'Outfit-SemiBold',
          color: config.textColor,
          marginLeft: 4,
        }}
      >
        {config.label}
      </Text>
    </LinearGradient>
  );
};

export default HalalBadge;
