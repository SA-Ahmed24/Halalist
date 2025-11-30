/**
 * HalalBadge Component
 * Color-coded badge for halal type
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../utils/colors';

interface HalalBadgeProps {
  halalType: 'hand_slaughter' | 'machine_slaughter' | 'halal_certified' | 'muslim_owned';
  size?: 'small' | 'medium' | 'large';
}

const HALAL_TYPE_LABELS = {
  hand_slaughter: 'Hand',
  machine_slaughter: 'Machine',
  halal_certified: 'Certified',
  muslim_owned: 'Muslim Owned',
};

const HALAL_TYPE_COLORS = {
  hand_slaughter: colors.halalHand,
  machine_slaughter: colors.halalMachine,
  halal_certified: colors.halalCertified,
  muslim_owned: colors.halalMuslimOwned,
};

export default function HalalBadge({ halalType, size = 'medium' }: HalalBadgeProps) {
  const backgroundColor = HALAL_TYPE_COLORS[halalType];
  const label = HALAL_TYPE_LABELS[halalType];

  const sizeStyles = {
    small: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      fontSize: 10,
      borderRadius: 8,
    },
    medium: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      fontSize: 11,
      borderRadius: 10,
    },
    large: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      fontSize: 13,
      borderRadius: 12,
    },
  };

  const currentSize = sizeStyles[size];

  return (
    <View style={[styles.badge, { backgroundColor }, currentSize]}>
      <Text style={[styles.text, { fontSize: currentSize.fontSize }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
  },
  text: {
    color: colors.white,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});

