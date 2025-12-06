/**
 * Avatar Component
 * Displays user profile picture or initials as fallback
 */

import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ImageStyle,
  ViewStyle,
} from 'react-native';
import { User } from '../types';
import { colors } from '../utils/colors';

interface AvatarProps {
  user: User;
  size?: number;
  style?: ViewStyle;
}

export default function Avatar({ user, size = 32, style }: AvatarProps) {
  // Get initials from first and last name
  const getInitials = (): string => {
    const firstName = user.first_name?.trim() || '';
    const lastName = user.last_name?.trim() || '';
    
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    } else if (firstName) {
      return firstName[0].toUpperCase();
    } else if (user.email) {
      return user.email[0].toUpperCase();
    }
    return '?';
  };

  const initials = getInitials();
  const hasProfilePhoto = user.profile_photo && user.profile_photo.trim() !== '';

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }, style]}>
      {hasProfilePhoto ? (
        <Image
          source={{ uri: user.profile_photo }}
          style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.initialsContainer, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.initials, { fontSize: size * 0.4 }]}>
            {initials}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.primaryLight,
  },
  image: {
    backgroundColor: colors.primaryLight,
  },
  initialsContainer: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: colors.white,
    fontWeight: '600',
  },
});

