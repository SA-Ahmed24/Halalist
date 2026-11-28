import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';

interface ProgressDotsProps {
  total: number;
  current: number;
}

const ProgressDots: React.FC<ProgressDotsProps> = ({ total, current }) => {
  const { colors } = useTheme();

  const dots = Array.from({ length: total }, (_, index) => {
    const isActive = index === current;
    const isPassed = index < current;

    if (isActive) {
      return (
        <LinearGradient
          key={index}
          colors={[colors.gradient1, colors.gradient2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            shadowColor: colors.glowPrimary,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 4,
            elevation: 2,
          }}
        />
      );
    }

    return (
      <View
        key={index}
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: isPassed ? colors.success : colors.divider,
        }}
      />
    );
  });

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
      }}
    >
      {dots}
    </View>
  );
};

export default ProgressDots;
