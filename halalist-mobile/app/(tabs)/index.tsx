/**
 * Home Screen - Redesigned
 * Clean, modern home screen with greeting, quick pick CTA, moods, and restaurant recommendations
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StatusBar,
  FlatList,
  Dimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Restaurant } from '../../types';
import { colors } from '../../utils/colors';
import { fontSize, fontWeight, spacing, borderRadius, shadows } from '../../utils/theme';
import { restaurantService } from '../../services/restaurants';
import { useAuth } from '../../context/AuthContext';
import SectionHeader from '../../components/SectionHeader';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const MOODS = [
  { id: 'quick-bite', label: 'Quick Bite', icon: '🍕', color: '#FF5722' },
  { id: 'friends', label: 'With Friends', icon: '👫', color: '#E91E63' },
  { id: 'family', label: 'Family Dinner', icon: '👨‍👩‍👧‍👦', color: '#FF9800' },
  { id: 'date', label: 'Date Night', icon: '💑', color: '#E91E63' },
  { id: 'budget', label: 'Budget Eats', icon: '💰', color: '#2196F3' },
  { id: 'special', label: 'Something Special', icon: '✨', color: '#9C27B0' },
];

const { width } = Dimensions.get('window');
const MINI_CARD_WIDTH = (width - 56) / 2; // 2 columns with 16px padding and gap

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [popularRestaurants, setPopularRestaurants] = useState<Restaurant[]>([]);
  const [friendsFavourites, setFriendsFavourites] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRestaurants = async () => {
    try {
      setError(null);
      const data = await restaurantService.getRestaurants();

      if (Array.isArray(data)) {
        // Simulate splitting data into "popular" and "friends' favorites"
        const half = Math.ceil(data.length / 2);
        setPopularRestaurants(data.slice(0, half));
        setFriendsFavourites(data.slice(half));
      } else {
        console.error('Invalid data format:', data);
        setPopularRestaurants([]);
        setFriendsFavourites([]);
      }
    } catch (error: any) {
      console.error('Error loading restaurants:', error);
      setError('Failed to load restaurants');
      setPopularRestaurants([]);
      setFriendsFavourites([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRestaurants();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadRestaurants();
  };

  const handleRestaurantPress = (restaurant: Restaurant) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/restaurant/${restaurant.id}`);
  };

  const handleQuickPickPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(tabs)/quick-pick');
  };

  const handleMoodPress = (moodId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // In a real app, would pass mood as parameter to quick-pick
    router.push('/(tabs)/quick-pick');
  };

  const handleSeeAllPopular = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/(tabs)/search');
  };

  const handleSeeAllFriends = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/(tabs)/friends');
  };

  const firstName = user?.first_name || 'Friend';

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.white} />
        <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
          <Text style={styles.greeting}>Hey, {firstName}! 👋</Text>
        </View>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
        >
          <View style={styles.skeletonContainer}>
            <LoadingSkeleton width="80%" height={32} style={{ marginBottom: spacing.lg }} />
            <LoadingSkeleton width="100%" height={120} style={{ marginBottom: spacing.xxxl }} />
            <LoadingSkeleton width="60%" height={24} style={{ marginBottom: spacing.lg }} />
            <LoadingSkeleton width="100%" height={180} style={{ marginBottom: spacing.xl }} />
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {/* Header with Greeting */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
        <View>
          <Text style={styles.greeting}>Hey, {firstName}! 👋</Text>
          <Text style={styles.subtitle}>Ready to find your next spot?</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Quick Pick CTA Card */}
        <TouchableOpacity
          style={styles.quickPickCard}
          onPress={handleQuickPickPress}
          activeOpacity={0.9}
        >
          <View style={styles.quickPickContent}>
            <Text style={styles.quickPickTitle}>Can't decide where to eat?</Text>
            <Text style={styles.quickPickSubtitle}>Let AI pick for you ⚡</Text>
          </View>
        </TouchableOpacity>

        {/* Mood Section */}
        <View style={styles.moodSection}>
          <Text style={styles.sectionTitle}>What's the vibe?</Text>
          <FlatList
            data={MOODS}
            renderItem={({ item: mood }) => (
              <TouchableOpacity
                style={styles.moodCard}
                onPress={() => handleMoodPress(mood.id)}
                activeOpacity={0.8}
              >
                <Text style={styles.moodEmoji}>{mood.icon}</Text>
                <Text style={styles.moodLabel}>{mood.label}</Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            numColumns={3}
            columnWrapperStyle={styles.moodRow}
            contentContainerStyle={styles.moodList}
          />
        </View>

        {/* Popular Near You Section */}
        <View style={styles.section}>
          <SectionHeader
            title="Popular Near You"
            actionText="See All"
            onAction={handleSeeAllPopular}
            style={styles.sectionHeader}
          />
          {popularRestaurants.length === 0 ? (
            <View style={styles.emptyMessage}>
              <Text style={styles.emptyText}>No restaurants found</Text>
            </View>
          ) : (
            <FlatList
              data={popularRestaurants}
              renderItem={({ item: restaurant }) => (
                <MiniRestaurantCard
                  restaurant={restaurant}
                  onPress={() => handleRestaurantPress(restaurant)}
                />
              )}
              keyExtractor={(item) => `popular-${item.id}`}
              scrollEnabled={false}
              numColumns={2}
              columnWrapperStyle={styles.restaurantRow}
              contentContainerStyle={styles.restaurantGrid}
            />
          )}
        </View>

        {/* Friends' Favorites Section */}
        <View style={styles.section}>
          <SectionHeader
            title="Friends' Picks 👥"
            actionText="See All"
            onAction={handleSeeAllFriends}
            style={styles.sectionHeader}
          />
          {friendsFavourites.length === 0 ? (
            <View style={styles.emptyMessage}>
              <Text style={styles.emptyText}>No restaurants found</Text>
            </View>
          ) : (
            <FlatList
              data={friendsFavourites}
              renderItem={({ item: restaurant }) => (
                <MiniRestaurantCard
                  restaurant={restaurant}
                  onPress={() => handleRestaurantPress(restaurant)}
                  friendName="Your friend"
                />
              )}
              keyExtractor={(item) => `friends-${item.id}`}
              scrollEnabled={false}
              numColumns={2}
              columnWrapperStyle={styles.restaurantRow}
              contentContainerStyle={styles.restaurantGrid}
            />
          )}
        </View>

        {/* Bottom Padding */}
        <View style={{ height: spacing.xxxl }} />
      </ScrollView>
    </View>
  );
}

/**
 * Mini Restaurant Card Component
 * Inline component for horizontal scrolling cards
 */
interface MiniRestaurantCardProps {
  restaurant: Restaurant;
  onPress: () => void;
  friendName?: string;
}

function MiniRestaurantCard({
  restaurant,
  onPress,
  friendName,
}: MiniRestaurantCardProps) {
  const getPhotoUrl = () => {
    if (restaurant.photos && Array.isArray(restaurant.photos) && restaurant.photos.length > 0) {
      const photo = restaurant.photos[0];
      return photo && typeof photo === 'string'
        ? photo
        : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400';
    }
    return 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400';
  };

  const renderStars = (rating: number | string | undefined) => {
    const numRating = typeof rating === 'string' ? parseFloat(rating) : rating || 0;
    if (isNaN(numRating) || numRating === 0) return '⭐';

    const fullStars = Math.floor(numRating);
    const hasHalfStar = numRating % 1 >= 0.5;
    const stars = [];

    for (let i = 0; i < fullStars; i++) {
      stars.push('⭐');
    }
    if (hasHalfStar && stars.length < 5) {
      stars.push('⭐');
    }

    return stars.join('') || '⭐';
  };

  const getHalalBadgeColor = (type: string) => {
    switch (type) {
      case 'hand_slaughter':
        return colors.halalHand;
      case 'machine_slaughter':
        return colors.halalMachine;
      case 'halal_certified':
        return colors.halalCertified;
      case 'muslim_owned':
        return colors.halalMuslimOwned;
      default:
        return colors.primary;
    }
  };

  const cuisine = restaurant.cuisine_types?.[0] || 'Halal';

  return (
    <TouchableOpacity
      style={styles.miniCard}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {/* Photo Placeholder */}
      <View style={styles.miniPhotoContainer}>
        {getPhotoUrl() ? (
          <View
            style={[
              styles.miniPhoto,
              {
                backgroundColor: colors.primaryLight,
              },
            ]}
          >
            <Text style={styles.photoEmoji}>📷</Text>
          </View>
        ) : (
          <View
            style={[
              styles.miniPhoto,
              { backgroundColor: colors.primaryLight },
            ]}
          >
            <Text style={styles.photoEmoji}>🍽️</Text>
          </View>
        )}
      </View>

      {/* Restaurant Info */}
      <View style={styles.miniInfoContainer}>
        <Text style={styles.miniName} numberOfLines={2}>
          {restaurant.name}
        </Text>

        <Text style={styles.miniCuisine} numberOfLines={1}>
          {cuisine}
        </Text>

        {/* Rating */}
        <View style={styles.miniRatingContainer}>
          <Text style={styles.miniStars}>{renderStars(restaurant.average_rating)}</Text>
          <Text style={styles.miniRatingText}>
            {typeof restaurant.average_rating === 'number'
              ? restaurant.average_rating.toFixed(1)
              : '0.0'}
          </Text>
        </View>

        {/* Halal Badge */}
        <View
          style={[
            styles.miniBadge,
            { backgroundColor: getHalalBadgeColor(restaurant.halal_type) + '20' },
          ]}
        >
          <View
            style={[
              styles.miniBadgeDot,
              { backgroundColor: getHalalBadgeColor(restaurant.halal_type) },
            ]}
          />
          <Text style={[styles.miniBadgeText, { color: getHalalBadgeColor(restaurant.halal_type) }]}>
            Halal
          </Text>
        </View>

        {/* Friend Badge */}
        {friendName && (
          <Text style={styles.friendBadge}>Liked by {friendName}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    backgroundColor: colors.white,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
    borderBottomWidth: 0,
  },
  greeting: {
    fontSize: 24,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: fontWeight.regular,
  },
  scrollView: {
    flex: 1,
  },
  skeletonContainer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },

  /* Quick Pick CTA Card */
  quickPickCard: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    marginBottom: spacing.xxxl,
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.xxxl,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  quickPickContent: {
    alignItems: 'center',
  },
  quickPickTitle: {
    fontSize: 18,
    fontWeight: fontWeight.bold,
    color: colors.white,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  quickPickSubtitle: {
    fontSize: 16,
    fontWeight: fontWeight.semibold,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },

  /* Mood Section */
  moodSection: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    backgroundColor: colors.white,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  moodList: {
    paddingTop: spacing.sm,
  },
  moodRow: {
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  moodCard: {
    width: '30%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
  },
  moodEmoji: {
    fontSize: 32,
    marginBottom: spacing.md,
  },
  moodLabel: {
    fontSize: 12,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    textAlign: 'center',
  },

  /* Sections */
  section: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  sectionHeader: {
    marginBottom: spacing.xl,
  },

  /* Restaurant Grid */
  restaurantRow: {
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  restaurantGrid: {
    paddingTop: spacing.sm,
  },

  /* Mini Restaurant Card */
  miniCard: {
    width: MINI_CARD_WIDTH,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  miniPhotoContainer: {
    width: '100%',
    height: 120,
    backgroundColor: colors.background,
  },
  miniPhoto: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoEmoji: {
    fontSize: 36,
  },
  miniInfoContainer: {
    padding: spacing.md,
  },
  miniName: {
    fontSize: 15,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    height: 36,
  },
  miniCuisine: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    fontWeight: fontWeight.regular,
  },
  miniRatingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  miniStars: {
    fontSize: 12,
    marginRight: spacing.xs,
  },
  miniRatingText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },
  miniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginBottom: spacing.sm,
  },
  miniBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs,
  },
  miniBadgeText: {
    fontSize: 11,
    fontWeight: fontWeight.semibold,
  },
  friendBadge: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: fontWeight.regular,
  },

  /* Empty States */
  emptyMessage: {
    paddingVertical: spacing.xxxl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: fontWeight.regular,
  },
});
