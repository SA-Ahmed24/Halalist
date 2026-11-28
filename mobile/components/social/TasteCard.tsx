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
import { TasteCard as TasteCardType } from '../../types/social';
import HalalBadge from '../restaurant/HalalBadge';
import {
  HeartIcon,
  HeartFilledIcon,
  StarIcon,
  StarOutlineIcon,
  ChatIcon,
  ShareIcon,
} from '../ui/Icons';

interface TasteCardProps {
  tasteCard: TasteCardType;
  onPress?: () => void;
  onLikePress?: () => Promise<void>;
  likeLoading?: boolean;
}

const TasteCard: React.FC<TasteCardProps> = ({
  tasteCard,
  onPress,
  onLikePress,
  likeLoading = false,
}) => {
  const { colors } = useTheme();
  const [liked, setLiked] = useState(tasteCard.is_liked || false);
  const [likeCount, setLikeCount] = useState(tasteCard.like_count || 0);

  const handleLikePress = async () => {
    if (!onLikePress) return;

    try {
      setLiked(!liked);
      setLikeCount(liked ? likeCount - 1 : likeCount + 1);
      await onLikePress();
    } catch (error) {
      setLiked(liked);
      setLikeCount(tasteCard.like_count || 0);
      console.error('Error toggling like:', error);
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <View key={i}>
          {i <= rating ? (
            <StarIcon size={16} color={colors.primary} />
          ) : (
            <StarOutlineIcon size={16} color={colors.textTertiary} />
          )}
        </View>
      );
    }
    return stars;
  };

  const hasPhoto = !!tasteCard.dish_photo;
  const userName = tasteCard.user?.firstName
    ? `${tasteCard.user.firstName} ${tasteCard.user.lastName || ''}`.trim()
    : tasteCard.user?.username || 'Anonymous';

  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <TouchableOpacity
      style={{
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
      }}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* Photo Section */}
      <View style={{ position: 'relative', height: 220 }}>
        {hasPhoto ? (
          <ImageBackground
            source={{ uri: tasteCard.dish_photo }}
            style={{ flex: 1, justifyContent: 'flex-end' }}
            imageStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
          >
            <LinearGradient
              colors={['rgba(0, 0, 0, 0)', 'rgba(232, 145, 58, 0.15)']}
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
        {tasteCard.restaurant?.halal_type && (
          <View style={{ position: 'absolute', top: 12, right: 12 }}>
            <HalalBadge type={tasteCard.restaurant.halal_type} size="small" />
          </View>
        )}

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
        {/* User Info Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <LinearGradient
            colors={[colors.gradient1, colors.gradient2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 8,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontFamily: 'Outfit-Bold',
                color: colors.textInverse,
              }}
            >
              {userInitial}
            </Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: 'Outfit-SemiBold',
                color: colors.text,
              }}
              numberOfLines={1}
            >
              {userName}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'DMSans-Regular',
                color: colors.textTertiary,
                marginTop: 2,
              }}
            >
              {formatTime(tasteCard.created_at)}
            </Text>
          </View>
        </View>

        {/* Restaurant Name */}
        {tasteCard.restaurant && (
          <Text
            style={{
              fontSize: 16,
              fontFamily: 'Outfit-SemiBold',
              color: colors.primary,
              marginBottom: 8,
            }}
            numberOfLines={2}
          >
            {tasteCard.restaurant.name}
          </Text>
        )}

        {/* Verdict */}
        <Text
          style={{
            fontSize: 18,
            fontFamily: 'Outfit-Bold',
            color: colors.text,
            marginBottom: 8,
          }}
        >
          {tasteCard.verdict}
        </Text>

        {/* Rating Stars */}
        <View
          style={{
            flexDirection: 'row',
            gap: 4,
            marginBottom: 12,
          }}
        >
          {renderStars(tasteCard.rating)}
        </View>

        {/* Would Go Back Indicator */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
            backgroundColor: colors.surface,
            borderRadius: 8,
            alignSelf: 'flex-start',
          }}
        >
          {tasteCard.would_go_back ? (
            <Text style={{ fontSize: 16 }}>👍</Text>
          ) : (
            <Text style={{ fontSize: 16 }}>👎</Text>
          )}
          <Text
            style={{
              fontSize: 13,
              fontFamily: 'DMSans-Medium',
              color: colors.text,
            }}
          >
            {tasteCard.would_go_back ? 'Would go back' : "Wouldn't go back"}
          </Text>
        </View>

        {/* Body Text */}
        {tasteCard.body && (
          <Text
            style={{
              fontSize: 14,
              fontFamily: 'DMSans-Regular',
              color: colors.textSecondary,
              lineHeight: 20,
              marginBottom: 12,
            }}
            numberOfLines={3}
          >
            {tasteCard.body}
          </Text>
        )}

        {/* Like Count Footer */}
        <View
          style={{
            paddingTop: 8,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontFamily: 'DMSans-Medium',
              color: colors.textSecondary,
            }}
          >
            {likeCount} {likeCount === 1 ? 'like' : 'likes'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default TasteCard;
