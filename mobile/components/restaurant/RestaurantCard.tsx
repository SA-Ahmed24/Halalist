import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ImageBackground,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { Restaurant } from '../../types/restaurant';
import HalalBadge from './HalalBadge';
import {
  HeartIcon,
  HeartFilledIcon,
  StarIcon,
  MapPinIcon,
} from '../ui/Icons';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onPress?: () => void;
  onLikePress?: () => Promise<void>;
  likeLoading?: boolean;
}

const RestaurantCard: React.FC<RestaurantCardProps> = ({
  restaurant,
  onPress,
  onLikePress,
  likeLoading = false,
}) => {
  const { colors } = useTheme();
  const [liked, setLiked] = useState(restaurant.is_liked || false);

  const handleLikePress = async () => {
    if (!onLikePress) return;

    try {
      setLiked(!liked);
      await onLikePress();
    } catch (error) {
      setLiked(liked);
      console.error('Error toggling like:', error);
    }
  };

  const hasPhoto = !!restaurant.photo_url;
  const priceDisplay = restaurant.price_range
    ? ''.padEnd(restaurant.price_range.length, '$')
    : '$';

  return (
    <TouchableOpacity
      style={[
        {
          borderRadius: 16,
          backgroundColor: colors.cardBackground,
          overflow: 'hidden',
          marginBottom: 16,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          shadowColor: colors.glowPrimary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 3,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* Photo Section */}
      <View style={{ position: 'relative', height: 200 }}>
        {hasPhoto ? (
          <ImageBackground
            source={{ uri: restaurant.photo_url }}
            style={{ flex: 1, justifyContent: 'flex-end' }}
            imageStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
          >
            <LinearGradient
              colors={['rgba(0, 0, 0, 0)', 'rgba(232, 145, 58, 0.1)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{ flex: 1 }}
            />
          </ImageBackground>
        ) : (
          <LinearGradient
            colors={[colors.gradient1, colors.gradient2]}
            style={{ flex: 1 }}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        )}

        {/* Halal Badge - Top Right */}
        <View
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
          }}
        >
          <HalalBadge type={restaurant.halal_type} size="small" />
        </View>

        {/* Like Button - Bottom Right */}
        <TouchableOpacity
          style={{
            position: 'absolute',
            bottom: 12,
            right: 12,
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.surface,
            justifyContent: 'center',
            alignItems: 'center',
            shadowColor: colors.glowPrimary,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
            elevation: 2,
          }}
          onPress={handleLikePress}
          disabled={likeLoading}
        >
          {likeLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : liked ? (
            <HeartFilledIcon size={22} color={colors.primary} />
          ) : (
            <HeartIcon size={22} color={colors.textSecondary} />
          )}
        </TouchableOpacity>
      </View>

      {/* Content Section */}
      <View style={{ padding: 12 }}>
        {/* Restaurant Name */}
        <Text
          style={{
            fontSize: 18,
            fontFamily: 'Outfit-Bold',
            color: colors.text,
            marginBottom: 8,
            lineHeight: 24,
          }}
          numberOfLines={2}
        >
          {restaurant.name}
        </Text>

        {/* Cuisine & Neighborhood */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          {restaurant.cuisine_type && (
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
              }}
            >
              {restaurant.cuisine_type}
            </Text>
          )}
          {restaurant.cuisine_type && restaurant.neighborhood && (
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
                marginHorizontal: 4,
              }}
            >
              {' • '}
            </Text>
          )}
          {restaurant.neighborhood && (
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
                flex: 1,
              }}
              numberOfLines={1}
            >
              {restaurant.neighborhood}
            </Text>
          )}
        </View>

        {/* Info Row: Price, Rating, Distance */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {restaurant.price_range && (
            <Text
              style={{
                fontSize: 14,
                fontFamily: 'Outfit-Bold',
                color: colors.primary,
              }}
            >
              {priceDisplay}
            </Text>
          )}

          {restaurant.rating && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <StarIcon size={14} color={colors.primary} />
              <Text
                style={{
                  fontSize: 13,
                  fontFamily: 'DMSans-SemiBold',
                  color: colors.text,
                }}
              >
                {restaurant.rating.toFixed(1)}
              </Text>
              {restaurant.review_count && (
                <Text
                  style={{
                    fontSize: 12,
                    fontFamily: 'DMSans-Regular',
                    color: colors.textSecondary,
                  }}
                >
                  ({restaurant.review_count})
                </Text>
              )}
            </View>
          )}

          {restaurant.distance && (
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'DMSans-Regular',
                color: colors.textTertiary,
                marginLeft: 'auto',
              }}
            >
              {restaurant.distance.toFixed(1)} km
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default RestaurantCard;
