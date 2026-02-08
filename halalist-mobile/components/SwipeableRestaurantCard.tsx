/**
 * Swipeable Restaurant Card
 * Card with swipe gestures and big animations
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Restaurant } from '../types';
import { colors } from '../utils/colors';
import HalalBadge from './HalalBadge';
import Avatar from './Avatar';
import FriendsLikedModal from './FriendsLikedModal';
import CelebrationAnimation from './CelebrationAnimation';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;
const SWIPE_THRESHOLD = 120;

interface SwipeableRestaurantCardProps {
  restaurant: Restaurant;
  onPress: () => void;
  onLikePress: () => void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  index: number;
}

export default function SwipeableRestaurantCard({
  restaurant,
  onPress,
  onLikePress,
  index,
  onSwipeLeft,
  onSwipeRight,
}: SwipeableRestaurantCardProps) {
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isLiked, setIsLiked] = useState(restaurant.is_liked === true || restaurant.is_liked === 'true');
  
  // Entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  
  // Swipe animations
  const pan = useRef(new Animated.ValueXY()).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;
  
  // Like animation
  const likeScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Stagger entrance
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        delay: index * 80,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        delay: index * 80,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay: index * 80,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    setIsLiked(restaurant.is_liked === true || restaurant.is_liked === 'true');
  }, [restaurant.is_liked]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        pan.setValue({ x: gestureState.dx, y: gestureState.dy });
        const rotation = gestureState.dx / 20;
        rotateAnim.setValue(rotation);
        const opacity = 1 - Math.abs(gestureState.dx) / 300;
        opacityAnim.setValue(Math.max(0.5, opacity));
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (Math.abs(gestureState.dx) > SWIPE_THRESHOLD) {
          // Swipe detected
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          
          const direction = gestureState.dx > 0 ? 1 : -1;
          Animated.parallel([
            Animated.timing(pan, {
              toValue: { x: direction * width * 1.5, y: gestureState.dy },
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(rotateAnim, {
              toValue: direction * 30,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]).start(() => {
            if (direction > 0 && onSwipeRight) {
              onSwipeRight();
            } else if (direction < 0 && onSwipeLeft) {
              onSwipeLeft();
            }
            // Reset
            pan.setValue({ x: 0, y: 0 });
            rotateAnim.setValue(0);
            opacityAnim.setValue(1);
          });
        } else {
          // Snap back
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }).start();
          Animated.spring(rotateAnim, {
            toValue: 0,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }).start();
          Animated.spring(opacityAnim, {
            toValue: 1,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const handleLikePress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const newLikedState = !isLiked;
    setIsLiked(newLikedState);
    
    if (newLikedState) {
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 2500);
    }
    
    // Animate like button
    Animated.sequence([
      Animated.spring(likeScaleAnim, {
        toValue: 1.5,
        tension: 300,
        friction: 3,
        useNativeDriver: true,
      }),
      Animated.spring(likeScaleAnim, {
        toValue: 1,
        tension: 300,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();
    
    onLikePress();
  };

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

  const getPhotoUrl = () => {
    if (restaurant.photos && Array.isArray(restaurant.photos) && restaurant.photos.length > 0) {
      const photo = restaurant.photos[0];
      return photo && typeof photo === 'string' ? photo : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800';
    }
    return 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800';
  };

  const getFriendsList = () => {
    if (Array.isArray(restaurant.friends_who_liked)) {
      return restaurant.friends_who_liked;
    }
    return [];
  };

  const friendsList = getFriendsList();
  const friendsCount = friendsList.length;

  const rotate = rotateAnim.interpolate({
    inputRange: [-30, 0, 30],
    outputRange: ['-15deg', '0deg', '15deg'],
  });

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim },
            { translateX: pan.x },
            { translateY: Animated.add(slideAnim, pan.y) },
            { rotate },
          ],
        },
      ]}
      {...panResponder.panHandlers}
    >
      <TouchableOpacity onPress={onPress} activeOpacity={0.95}>
        {/* Restaurant Image - Larger and more prominent */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: getPhotoUrl() }}
            style={styles.image}
            resizeMode="cover"
          />
          {/* Gradient overlay for better text readability */}
          <View style={styles.gradientOverlay} />
          
          {/* Like Button - Bigger and more prominent */}
          <TouchableOpacity
            style={styles.likeButton}
            onPress={handleLikePress}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            activeOpacity={0.8}
          >
            <Animated.View
              style={{
                transform: [{ scale: likeScaleAnim }],
              }}
            >
              <Text style={styles.likeIcon}>
                {isLiked ? '❤️' : '🤍'}
              </Text>
            </Animated.View>
          </TouchableOpacity>
          
          {/* Friends who liked */}
          {friendsCount > 0 && (
            <TouchableOpacity
              style={styles.friendsBadge}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowFriendsModal(true);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.friendsContent}>
                <View style={styles.avatarsContainer}>
                  {friendsList.slice(0, 3).map((friend, index) => (
                    <View
                      key={friend.id}
                      style={[
                        styles.avatarWrapper,
                        { marginLeft: index > 0 ? -8 : 0 },
                      ]}
                    >
                      <Avatar user={friend} size={28} />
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
      </TouchableOpacity>

      {/* Friends Liked Modal */}
      <FriendsLikedModal
        visible={showFriendsModal}
        friends={friendsList}
        restaurantName={restaurant.name || 'Restaurant'}
        onClose={() => setShowFriendsModal(false)}
      />

      {/* Celebration Animation */}
      <CelebrationAnimation visible={showCelebration} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    marginBottom: 20,
    marginHorizontal: 16,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 280,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    backgroundColor: 'transparent',
  },
  likeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 28,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  likeIcon: {
    fontSize: 28,
  },
  friendsBadge: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 24,
    minHeight: 40,
  },
  friendsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  moreAvatars: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreAvatarsText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  thumbsUpContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  thumbsUpIcon: {
    fontSize: 16,
  },
  friendsCountText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  infoContainer: {
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 12,
    letterSpacing: -0.5,
  },
  cuisineContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8,
  },
  cuisineTag: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  cuisineText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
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
    fontSize: 16,
    marginRight: 6,
  },
  rating: {
    fontSize: 15,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  priceRange: {
    fontSize: 18,
    color: colors.textPrimary,
    fontWeight: '700',
  },
});

