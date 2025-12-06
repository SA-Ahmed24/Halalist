/**
 * RestaurantCard Component
 * Reusable card component for displaying restaurant information
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Restaurant } from '../types';
import { colors } from '../utils/colors';
import HalalBadge from './HalalBadge';
import Avatar from './Avatar';
import FriendsLikedModal from './FriendsLikedModal';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onPress: () => void;
  onLikePress: () => void;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32; // 16px padding on each side

export default function RestaurantCard({
  restaurant,
  onPress,
  onLikePress,
}: RestaurantCardProps) {
  const [showFriendsModal, setShowFriendsModal] = useState(false);

  const renderStars = (rating: number | string | undefined) => {
    const numRating = typeof rating === 'string' ? parseFloat(rating) : (rating || 0);
    if (isNaN(numRating) || numRating === 0) return '⭐';
    
    const fullStars = Math.floor(numRating);
    const hasHalfStar = numRating % 1 >= 0.5;
    const stars = [];

    for (let i = 0; i < fullStars; i++) {
      stars.push('⭐');
    }
    if (hasHalfStar) {
      stars.push('⭐');
    }

    return stars.join('') || '⭐';
  };

  const renderPriceRange = (range: number) => {
    return '$'.repeat(range);
  };

  // Safely get photo URL
  const getPhotoUrl = () => {
    if (restaurant.photos && Array.isArray(restaurant.photos) && restaurant.photos.length > 0) {
      const photo = restaurant.photos[0];
      return photo && typeof photo === 'string' ? photo : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800';
    }
    return 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800';
  };

  // Safely get friends list
  const getFriendsList = () => {
    if (Array.isArray(restaurant.friends_who_liked)) {
      return restaurant.friends_who_liked;
    }
    // Backward compatibility: if it's a number (old API), return empty array
    if (typeof restaurant.friends_who_liked === 'number') {
      return [];
    }
    return [];
  };

  const friendsList = getFriendsList();
  const friendsCount = friendsList.length;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      {/* Restaurant Image */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: getPhotoUrl() }}
          style={styles.image}
          resizeMode="cover"
        />
        {/* Like Button */}
        <TouchableOpacity
          style={styles.likeButton}
          onPress={onLikePress}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.likeIcon}>
            {restaurant.is_liked === true || restaurant.is_liked === 'true' ? '❤️' : '🤍'}
          </Text>
        </TouchableOpacity>
        {/* Friends who liked */}
        {friendsCount > 0 && (
          <TouchableOpacity
            style={styles.friendsBadge}
            onPress={() => setShowFriendsModal(true)}
            activeOpacity={0.8}
          >
            <View style={styles.friendsContent}>
              {/* Avatars */}
              <View style={styles.avatarsContainer}>
                {friendsList.slice(0, 3).map((friend, index) => (
                  <View
                    key={friend.id}
                    style={[
                      styles.avatarWrapper,
                      { marginLeft: index > 0 ? -8 : 0 },
                    ]}
                  >
                    <Avatar user={friend} size={24} />
                  </View>
                ))}
                {friendsCount > 3 && (
                  <View style={[styles.avatarWrapper, { marginLeft: -8 }]}>
                    <View style={styles.moreAvatars}>
                      <Text style={styles.moreAvatarsText}>+{friendsCount - 3}</Text>
                    </View>
                  </View>
                )}
              </View>
              {/* Thumbs up and count */}
              <View style={styles.thumbsUpContainer}>
                <Text style={styles.thumbsUpIcon}>👍</Text>
                <Text style={styles.friendsCountText}>{friendsCount}</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
      </View>

      {/* Restaurant Info */}
      <View style={styles.infoContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={1}>
            {restaurant.name || 'Restaurant'}
          </Text>
          {restaurant.halal_type && <HalalBadge halalType={restaurant.halal_type} />}
        </View>

        {/* Cuisine Tags */}
        {restaurant.cuisine_types && Array.isArray(restaurant.cuisine_types) && restaurant.cuisine_types.length > 0 ? (
          <View style={styles.cuisineContainer}>
            {restaurant.cuisine_types.slice(0, 3).map((cuisine, index) => {
              const cuisineStr = String(cuisine || '').trim();
              if (!cuisineStr) return null;
              return (
                <View key={index} style={styles.cuisineTag}>
                  <Text style={styles.cuisineText}>{cuisineStr}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

          {/* Rating and Price */}
          <View style={styles.metaRow}>
            <View style={styles.ratingContainer}>
              <Text style={styles.stars}>
                {renderStars(restaurant.average_rating)}
              </Text>
              <Text style={styles.rating}>
                {typeof restaurant.average_rating === 'number' 
                  ? restaurant.average_rating.toFixed(1)
                  : parseFloat(restaurant.average_rating?.toString() || '0').toFixed(1)
                } ({restaurant.review_count || 0})
              </Text>
            </View>
            <Text style={styles.priceRange}>
              {renderPriceRange(restaurant.price_range || 1)}
            </Text>
          </View>
      </View>

      {/* Friends Liked Modal */}
      <FriendsLikedModal
        visible={showFriendsModal}
        friends={friendsList}
        restaurantName={restaurant.name || 'Restaurant'}
        onClose={() => setShowFriendsModal(false)}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    marginBottom: 16,
    marginHorizontal: 16,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 200,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  likeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: colors.white,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  likeIcon: {
    fontSize: 20,
  },
  friendsBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    minHeight: 36,
  },
  friendsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 14,
    overflow: 'hidden',
  },
  moreAvatars: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreAvatarsText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  thumbsUpContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  thumbsUpIcon: {
    fontSize: 14,
  },
  friendsCountText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  infoContainer: {
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  cuisineContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  },
  cuisineTag: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  cuisineText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stars: {
    fontSize: 14,
    marginRight: 4,
  },
  rating: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  priceRange: {
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '600',
  },
});

