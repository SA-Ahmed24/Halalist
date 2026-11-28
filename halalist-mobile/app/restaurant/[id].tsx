/**
 * Restaurant Detail Screen
 * Premium restaurant detail page with polished design
 * Hero image, restaurant info, dishes, friends who liked, and action buttons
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
  SafeAreaView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Restaurant } from '../../types';
import { colors } from '../../utils/colors';
import { spacing, fontSize, fontWeight } from '../../utils/theme';
import { restaurantService } from '../../services/restaurants';
import HalalBadge from '../../components/HalalBadge';
import FriendsLikedModal from '../../components/FriendsLikedModal';
import Avatar from '../../components/Avatar';
import CelebrationAnimation from '../../components/CelebrationAnimation';
import SectionHeader from '../../components/SectionHeader';

const { width } = Dimensions.get('window');

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const likeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadRestaurant();
  }, [id]);

  useEffect(() => {
    if (restaurant) {
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [restaurant]);

  const loadRestaurant = async () => {
    if (!id) return;
    try {
      const data = await restaurantService.getRestaurant(parseInt(id));
      setRestaurant(data);
      setError(null);
    } catch (error: any) {
      console.error('Error loading restaurant:', error);
      setError('Failed to load restaurant details');
    } finally {
      setLoading(false);
    }
  };

  const handleLikePress = async () => {
    if (!restaurant) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Animate like button
    Animated.sequence([
      Animated.timing(likeAnim, {
        toValue: 1.2,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(likeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      const result = await restaurantService.toggleLike(restaurant.id);
      const wasLiked = !!restaurant.is_liked;
      const nowLiked = result.is_liked;

      setRestaurant({ ...restaurant, is_liked: result.is_liked });

      if (!wasLiked && nowLiked) {
        setShowCelebration(true);
        setTimeout(() => setShowCelebration(false), 2500);
      }
    } catch (error: any) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like');
    }
  };

  const handleGetDirections = () => {
    if (!restaurant) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${restaurant.latitude},${restaurant.longitude}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open maps');
    });
  };

  const handleCall = () => {
    if (!restaurant?.phone_number) return;
    const url = `tel:${restaurant.phone_number}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open dialer');
    });
  };

  const handleShare = () => {
    // Placeholder for share functionality
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Share', 'Share functionality coming soon');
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading restaurant...</Text>
      </View>
    );
  }

  if (error || !restaurant) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <TouchableOpacity onPress={() => router.back()} style={styles.errorBackButton}>
          <Text style={styles.errorBackButtonText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.errorContent}>
          <Text style={styles.errorTitle}>Oops!</Text>
          <Text style={styles.errorMessage}>{error || 'Restaurant not found'}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadRestaurant}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const images = (restaurant.photos && Array.isArray(restaurant.photos) && restaurant.photos.length > 0)
    ? restaurant.photos.filter(photo => photo && typeof photo === 'string')
    : [];

  const friendsList = Array.isArray(restaurant.friends_who_liked)
    ? restaurant.friends_who_liked
    : [];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Hero Image Section */}
        <View style={styles.heroContainer}>
          {images.length > 0 ? (
            <Image
              source={{ uri: images[0] }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]} />
          )}

          {/* Back Button - Overlay */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <View style={styles.backButtonCircle}>
              <Text style={styles.backButtonText}>←</Text>
            </View>
          </TouchableOpacity>

          {/* Like Button - Overlay */}
          <Animated.View
            style={[
              styles.likeButton,
              {
                transform: [{ scale: likeAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.likeButtonCircle}
              onPress={handleLikePress}
              activeOpacity={0.7}
            >
              <Text style={styles.likeButtonIcon}>
                {restaurant.is_liked ? '❤️' : '🤍'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Content Section */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: contentFadeAnim,
            },
          ]}
        >
          {/* Restaurant Info Header */}
          <View style={styles.infoHeader}>
            {/* Name and Badge Row */}
            <View style={styles.nameRow}>
              <Text style={styles.restaurantName}>{restaurant.name || 'Restaurant'}</Text>
              {restaurant.halal_type && (
                <View style={styles.badgeContainer}>
                  <HalalBadge halalType={restaurant.halal_type} size="large" />
                </View>
              )}
            </View>

            {/* Rating and Price Row */}
            <View style={styles.metaRow}>
              <View style={styles.ratingSection}>
                <Text style={styles.starsEmoji}>{renderStars(restaurant.average_rating)}</Text>
                <View style={styles.ratingText}>
                  <Text style={styles.ratingNumber}>
                    {typeof restaurant.average_rating === 'number'
                      ? restaurant.average_rating.toFixed(1)
                      : typeof restaurant.average_rating === 'string'
                      ? parseFloat(restaurant.average_rating).toFixed(1)
                      : '0.0'
                    }
                  </Text>
                  <Text style={styles.reviewCount}>
                    ({restaurant.review_count || 0} reviews)
                  </Text>
                </View>
              </View>
              <Text style={styles.priceRange}>
                {renderPriceRange(restaurant.price_range || 1)}
              </Text>
            </View>

            {/* Cuisines */}
            {restaurant.cuisine_types && Array.isArray(restaurant.cuisine_types) && restaurant.cuisine_types.length > 0 && (
              <View style={styles.cuisinesRow}>
                <Text style={styles.cuisinesText}>
                  {restaurant.cuisine_types
                    .filter(c => c && String(c).trim())
                    .map(c => String(c).trim())
                    .join(', ')}
                </Text>
              </View>
            )}

            {/* Address */}
            {restaurant.address && (
              <TouchableOpacity
                style={styles.addressRow}
                onPress={handleGetDirections}
                activeOpacity={0.7}
              >
                <Text style={styles.addressIcon}>📍</Text>
                <Text style={styles.addressText} numberOfLines={2}>
                  {restaurant.address}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Action Buttons Row */}
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnPrimary]}
              onPress={handleGetDirections}
              activeOpacity={0.7}
            >
              <Text style={styles.actionBtnIcon}>🗺️</Text>
              <Text style={styles.actionBtnText}>Directions</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnOutline]}
              onPress={handleShare}
              activeOpacity={0.7}
            >
              <Text style={styles.actionBtnIcon}>📤</Text>
              <Text style={[styles.actionBtnText, styles.actionBtnTextOutline]}>Share</Text>
            </TouchableOpacity>

            {restaurant.phone_number && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnOutline]}
                onPress={handleCall}
                activeOpacity={0.7}
              >
                <Text style={styles.actionBtnIcon}>☎️</Text>
                <Text style={[styles.actionBtnText, styles.actionBtnTextOutline]}>Call</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Description Section */}
          {restaurant.description && (
            <View style={styles.section}>
              <SectionHeader title="About" />
              <Text style={styles.descriptionText}>
                {restaurant.description}
              </Text>
            </View>
          )}

          {/* Popular Dishes Section */}
          {restaurant.popular_dishes && Array.isArray(restaurant.popular_dishes) && restaurant.popular_dishes.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="Popular Dishes" />
              <View style={styles.dishesList}>
                {restaurant.popular_dishes.map((dish, index) => {
                  if (!dish || typeof dish !== 'object') return null;
                  const dishName = String(dish.name || '').trim();
                  const dishPrice = String(dish.price || '').trim();
                  if (!dishName) return null;
                  return (
                    <View key={index}>
                      <View style={styles.dishItemRow}>
                        <Text style={styles.dishName}>{dishName}</Text>
                        <Text style={styles.dishPrice}>{dishPrice}</Text>
                      </View>
                      {index < restaurant.popular_dishes.length - 1 && (
                        <View style={styles.dishDivider} />
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Friends Who Liked Section */}
          {friendsList.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="Friends Who Liked" />
              <TouchableOpacity
                style={styles.friendsAvatarsRow}
                onPress={() => setShowFriendsModal(true)}
                activeOpacity={0.8}
              >
                <View style={styles.avatarsList}>
                  {friendsList.slice(0, 5).map((friend, index) => (
                    <View
                      key={friend.id}
                      style={[
                        styles.avatarCircle,
                        { marginLeft: index > 0 ? -12 : 0, zIndex: friendsList.length - index },
                      ]}
                    >
                      <Avatar user={friend} size={40} />
                    </View>
                  ))}
                  {friendsList.length > 5 && (
                    <View style={[styles.avatarCircle, styles.moreAvatarCircle]}>
                      <Text style={styles.moreAvatarText}>+{friendsList.length - 5}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.friendsViewAllText}>Tap to see all</Text>
              </TouchableOpacity>
            </View>
          )}

          {friendsList.length === 0 && (
            <View style={styles.section}>
              <SectionHeader title="Friends Who Liked" />
              <Text style={styles.emptyStateText}>
                Be the first to like this spot!
              </Text>
            </View>
          )}

          <View style={{ height: spacing.xxxl }} />
        </Animated.View>
      </ScrollView>

      {/* Celebration Animation */}
      <CelebrationAnimation visible={showCelebration} />

      {/* Friends Liked Modal */}
      {restaurant && (
        <FriendsLikedModal
          visible={showFriendsModal}
          friends={friendsList}
          restaurantName={restaurant.name || 'Restaurant'}
          onClose={() => setShowFriendsModal(false)}
        />
      )}
    </SafeAreaView>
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
    marginTop: spacing.md,
    fontSize: fontSize.lg,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  errorBackButton: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
  },
  errorBackButtonText: {
    fontSize: fontSize.lg,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  errorContent: {
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: fontSize.display,
    fontWeight: fontWeight.black,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  errorMessage: {
    fontSize: fontSize.lg,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  scrollView: {
    flex: 1,
  },
  heroContainer: {
    width: '100%',
    height: 200,
    position: 'relative',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    backgroundColor: '#E2E8F0',
  },
  backButton: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.lg,
    zIndex: 10,
  },
  backButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  backButtonText: {
    fontSize: 20,
    color: colors.textPrimary,
    fontWeight: fontWeight.bold,
  },
  likeButton: {
    position: 'absolute',
    top: spacing.xl,
    right: spacing.lg,
    zIndex: 10,
  },
  likeButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  likeButtonIcon: {
    fontSize: 22,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  infoHeader: {
    marginBottom: spacing.xl,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  restaurantName: {
    fontSize: 24,
    fontWeight: fontWeight.black,
    color: colors.secondary,
    flex: 1,
    marginRight: spacing.md,
  },
  badgeContainer: {
    alignItems: 'flex-end',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  ratingSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  starsEmoji: {
    fontSize: 16,
  },
  ratingText: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  ratingNumber: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  reviewCount: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },
  priceRange: {
    fontSize: 18,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  cuisinesRow: {
    marginBottom: spacing.md,
  },
  cuisinesText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  addressIcon: {
    fontSize: 16,
    marginTop: 2,
  },
  addressText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    flex: 1,
    fontWeight: fontWeight.medium,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  actionBtnPrimary: {
    backgroundColor: colors.primary,
  },
  actionBtnOutline: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  actionBtnIcon: {
    fontSize: 18,
  },
  actionBtnText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  actionBtnTextOutline: {
    color: colors.textPrimary,
  },
  section: {
    marginBottom: spacing.xxl,
  },
  descriptionText: {
    fontSize: fontSize.md,
    lineHeight: 22,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },
  dishesList: {
    backgroundColor: colors.white,
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
  },
  dishItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  dishName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
    flex: 1,
  },
  dishPrice: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    marginLeft: spacing.md,
  },
  dishDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  friendsAvatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  avatarsList: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.white,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  moreAvatarCircle: {
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreAvatarText: {
    color: colors.white,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  friendsViewAllText: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.md,
  },
  emptyStateText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
    fontStyle: 'italic',
  },
});

