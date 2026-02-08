/**
 * Restaurant Detail Screen
 * Shows full details of a restaurant including photos, description, popular dishes, etc.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  Dimensions,
  Animated,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Restaurant } from '../../types';
import { colors } from '../../utils/colors';
import { restaurantService } from '../../services/restaurants';
import HalalBadge from '../../components/HalalBadge';
import FriendsLikedModal from '../../components/FriendsLikedModal';
import Avatar from '../../components/Avatar';
import CelebrationAnimation from '../../components/CelebrationAnimation';

const { width } = Dimensions.get('window');

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageIndex, setImageIndex] = useState(0);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadRestaurant();
  }, [id]);

  useEffect(() => {
    if (restaurant) {
      // Content entrance animation
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }
  }, [restaurant]);

  const loadRestaurant = async () => {
    if (!id) return;
    try {
      const data = await restaurantService.getRestaurant(parseInt(id));
      setRestaurant(data);
    } catch (error: any) {
      console.error('Error loading restaurant:', error);
      Alert.alert('Error', 'Failed to load restaurant details.');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleLikePress = async () => {
    if (!restaurant) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await restaurantService.toggleLike(restaurant.id);
      const wasLiked = restaurant.is_liked === true || restaurant.is_liked === 'true';
      const nowLiked = result.is_liked;
      
      setRestaurant({ ...restaurant, is_liked: result.is_liked });
      
      // Show celebration if just liked
      if (!wasLiked && nowLiked) {
        setShowCelebration(true);
        setTimeout(() => setShowCelebration(false), 2500);
      }
    } catch (error: any) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like.');
    }
  };

  const handleGetDirections = () => {
    if (!restaurant) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${restaurant.latitude},${restaurant.longitude}`;
    Linking.openURL(url).catch(err => {
      Alert.alert('Error', 'Could not open maps.');
    });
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

  const renderPriceRange = (range: number | string | undefined) => {
    const numRange = typeof range === 'number' ? range : parseInt(String(range || '1'), 10);
    const validRange = isNaN(numRange) || numRange < 1 || numRange > 4 ? 1 : numRange;
    return '$'.repeat(validRange);
  };

  if (loading || !restaurant) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading restaurant...</Text>
      </View>
    );
  }

  const images = (restaurant.photos && Array.isArray(restaurant.photos) && restaurant.photos.length > 0)
    ? restaurant.photos.filter(photo => photo && typeof photo === 'string')
    : ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800'];

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: images[imageIndex] }}
            style={styles.image}
            resizeMode="cover"
          />
          {images.length > 1 && (
            <View style={styles.imageIndicators}>
              {images.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.indicator,
                    index === imageIndex && styles.indicatorActive,
                  ]}
                />
              ))}
            </View>
          )}
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: contentFadeAnim,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.name}>{restaurant.name || 'Restaurant'}</Text>
              {restaurant.halal_type && <HalalBadge halalType={restaurant.halal_type} size="large" />}
            </View>

            {/* Cuisine Tags */}
            {restaurant.cuisine_types && Array.isArray(restaurant.cuisine_types) && restaurant.cuisine_types.length > 0 && (
              <View style={styles.cuisineContainer}>
                {restaurant.cuisine_types.map((cuisine, index) => {
                  const cuisineStr = String(cuisine || '').trim();
                  if (!cuisineStr) return null;
                  return (
                    <View key={index} style={styles.cuisineTag}>
                      <Text style={styles.cuisineText}>{cuisineStr}</Text>
                    </View>
                  );
                })}
              </View>
            )}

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
                  } ({restaurant.review_count || 0} reviews)
                </Text>
              </View>
              <Text style={styles.priceRange}>
                {renderPriceRange(restaurant.price_range || 1)}
              </Text>
            </View>

            {/* Friends who liked */}
            {(() => {
              const friendsList = Array.isArray(restaurant.friends_who_liked) 
                ? restaurant.friends_who_liked 
                : [];
              const friendsCount = friendsList.length;
              return friendsCount > 0 ? (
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
              ) : null;
            })()}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleLikePress}
            >
              <Text style={styles.actionButtonIcon}>
                {restaurant.is_liked ? '❤️' : '🤍'}
              </Text>
              <Text style={styles.actionButtonText}>
                {restaurant.is_liked ? 'Liked' : 'Like'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionButtonIcon}>📤</Text>
              <Text style={styles.actionButtonText}>Share</Text>
            </TouchableOpacity>
          </View>

          {/* Description */}
          {restaurant.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.description}>{restaurant.description}</Text>
            </View>
          )}

          {/* Popular Dishes */}
          {restaurant.popular_dishes && Array.isArray(restaurant.popular_dishes) && restaurant.popular_dishes.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Popular Dishes</Text>
              {restaurant.popular_dishes.map((dish, index) => {
                if (!dish || typeof dish !== 'object') return null;
                const dishName = String(dish.name || '');
                const dishPrice = String(dish.price || '');
                if (!dishName) return null;
                return (
                  <View key={index} style={styles.dishItem}>
                    <View style={styles.dishInfo}>
                      <Text style={styles.dishName}>{dishName}</Text>
                      <Text style={styles.dishPrice}>{dishPrice}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Location */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <Text style={styles.address}>{restaurant.address}</Text>
            <Text style={styles.address}>
              {restaurant.city}, {restaurant.province} {restaurant.postal_code}
            </Text>
            {restaurant.phone_number && (
              <Text style={styles.phone}>{restaurant.phone_number}</Text>
            )}
          </View>

          {/* CTA Button */}
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={handleGetDirections}
            activeOpacity={0.8}
          >
            <Text style={styles.ctaButtonText}>Get Directions</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      {/* Celebration Animation */}
      <CelebrationAnimation visible={showCelebration} />

      {/* Friends Liked Modal */}
      {restaurant && (
        <FriendsLikedModal
          visible={showFriendsModal}
          friends={Array.isArray(restaurant.friends_who_liked) ? restaurant.friends_who_liked : []}
          restaurantName={restaurant.name || 'Restaurant'}
          onClose={() => setShowFriendsModal(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    width: '100%',
    height: 300,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  indicatorActive: {
    backgroundColor: colors.white,
    width: 24,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 20,
    color: colors.textPrimary,
  },
  content: {
    padding: 16,
  },
  header: {
    marginBottom: 20,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  name: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 12,
  },
  cuisineContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8,
  },
  cuisineTag: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  cuisineText: {
    color: colors.primaryDark,
    fontSize: 13,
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
    fontSize: 18,
    marginRight: 6,
  },
  rating: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  priceRange: {
    fontSize: 18,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionButtonIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
  },
  dishItem: {
    marginBottom: 12,
  },
  dishInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: 12,
    borderRadius: 8,
  },
  dishName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dishPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  address: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  phone: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 8,
  },
  friendsBadge: {
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    minHeight: 36,
    alignSelf: 'flex-start',
    marginTop: 12,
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
  ctaButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  ctaButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.white,
  },
});

