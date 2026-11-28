/**
 * Search/Browse Screen - Redesigned
 * Clean, modern search and filter interface with polished restaurant cards
 * Features: debounced search, multi-row filter chips, pull-to-refresh, loading states
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Restaurant } from '../../types';
import { colors } from '../../utils/colors';
import { spacing, borderRadius, fontSize, fontWeight, shadows } from '../../utils/theme';
import { restaurantService, RestaurantFilters } from '../../services/restaurants';
import SearchBar from '../../components/SearchBar';

const CUISINE_TYPES = [
  'All',
  'Pakistani',
  'Indian',
  'Turkish',
  'Lebanese',
  'Mediterranean',
  'Arab',
  'Afghan',
];

const HALAL_TYPES = [
  { value: 'all', label: 'All' },
  { value: 'hand_slaughter', label: 'Hand Slaughter' },
  { value: 'machine_slaughter', label: 'Machine Slaughter' },
  { value: 'halal_certified', label: 'Certified' },
  { value: 'muslim_owned', label: 'Muslim Owned' },
];

const PRICE_RANGES = [
  { value: 'all', label: 'All' },
  { value: 1, label: '$' },
  { value: 2, label: '$$' },
  { value: 3, label: '$$$' },
  { value: 4, label: '$$$$' },
];

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_PADDING = spacing.lg;
const CARD_WIDTH = SCREEN_WIDTH - CARD_PADDING * 2;

export default function SearchScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCuisine, setSelectedCuisine] = useState<string | null>(null);
  const [selectedHalalType, setSelectedHalalType] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | number | null>(null);

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load restaurants with current filters
  const loadRestaurants = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      setError(null);

      const filters: RestaurantFilters = {};
      if (searchQuery) filters.search = searchQuery;
      if (selectedCuisine && selectedCuisine !== 'All') filters.cuisine = selectedCuisine;
      if (selectedHalalType && selectedHalalType !== 'all') filters.halal_type = selectedHalalType;
      if (selectedPrice && selectedPrice !== 'all') filters.price_range = selectedPrice as number;

      const data = await restaurantService.getRestaurants(filters);
      setRestaurants(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading restaurants:', err);
      setError('Failed to load restaurants. Please try again.');
      setRestaurants([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchQuery, selectedCuisine, selectedHalalType, selectedPrice]);

  // Initial load
  useEffect(() => {
    loadRestaurants();
  }, []);

  // Debounced search
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      loadRestaurants(false);
    }, 300);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery, selectedCuisine, selectedHalalType, selectedPrice, loadRestaurants]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRestaurants(true);
  };

  const handleRestaurantPress = (id: number) => {
    router.push(`/restaurant/${id}`);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCuisine(null);
    setSelectedHalalType(null);
    setSelectedPrice(null);
  };

  const hasActiveFilters =
    searchQuery ||
    (selectedCuisine && selectedCuisine !== 'All') ||
    (selectedHalalType && selectedHalalType !== 'all') ||
    (selectedPrice && selectedPrice !== 'all');

  // Loading skeleton
  const renderLoadingSkeleton = () => (
    <>
      {[1, 2, 3, 4, 5].map(index => (
        <View key={index} style={styles.skeletonCard}>
          <View style={styles.skeletonImage} />
          <View style={{ flex: 1, justifyContent: 'space-between' }}>
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, { width: '70%' }]} />
            <View style={[styles.skeletonLine, { width: '50%' }]} />
          </View>
        </View>
      ))}
    </>
  );

  // Empty state
  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <Text style={styles.emptyIcon}>🍽️</Text>
      <Text style={styles.emptyTitle}>No restaurants found</Text>
      <Text style={styles.emptySubtitle}>
        {searchQuery || hasActiveFilters
          ? 'Try adjusting your filters or search terms'
          : 'Start searching to discover halal restaurants'}
      </Text>
    </View>
  );

  // Error state with retry
  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorIcon}>⚠️</Text>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorSubtitle}>{error}</Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => loadRestaurants()}>
        <Text style={styles.retryButtonText}>Try again</Text>
      </TouchableOpacity>
    </View>
  );

  // Restaurant card
  const renderRestaurantCard = ({ item }: { item: Restaurant }) => (
    <TouchableOpacity
      style={styles.restaurantCard}
      activeOpacity={0.7}
      onPress={() => handleRestaurantPress(item.id)}
    >
      {/* Left: Photo */}
      <View style={styles.photoContainer}>
        {item.photos && item.photos.length > 0 ? (
          <Text style={styles.photoPlaceholder}>📷</Text>
        ) : (
          <View style={styles.photoPlaceholderBox} />
        )}
      </View>

      {/* Right: Info */}
      <View style={styles.infoContainer}>
        {/* Name and Halal Badge Row */}
        <View style={styles.nameRow}>
          <Text style={styles.restaurantName} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={[styles.halalBadge, getHalalBadgeStyle(item.halal_type)]}>
            <Text style={styles.halalBadgeText}>
              {getHalalBadgeLabel(item.halal_type)}
            </Text>
          </View>
        </View>

        {/* Cuisine types */}
        {item.cuisine_types && item.cuisine_types.length > 0 && (
          <Text style={styles.cuisineText} numberOfLines={1}>
            {item.cuisine_types.join(', ')}
          </Text>
        )}

        {/* Price and Rating Row */}
        <View style={styles.footerRow}>
          <Text style={styles.priceText}>{getPriceLabel(item.price_range)}</Text>
          <View style={styles.ratingContainer}>
            <Text style={styles.ratingEmoji}>⭐</Text>
            <Text style={styles.ratingText}>
              {item.average_rating?.toFixed(1) || 'N/A'}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Search Bar */}
      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search restaurants..."
          autoFocus={false}
        />
      </View>

      {/* Filter Chips */}
      <ScrollView
        style={styles.filtersScrollView}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!loading && !error}
      >
        {/* Cuisine Filter Row */}
        <View style={styles.filterRowContainer}>
          <Text style={styles.filterRowTitle}>Cuisine</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {CUISINE_TYPES.map(cuisine => (
              <TouchableOpacity
                key={cuisine}
                style={[
                  styles.chip,
                  selectedCuisine === cuisine && styles.chipActive,
                ]}
                onPress={() =>
                  setSelectedCuisine(selectedCuisine === cuisine ? null : cuisine)
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedCuisine === cuisine && styles.chipTextActive,
                  ]}
                >
                  {cuisine}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Halal Type Filter Row */}
        <View style={styles.filterRowContainer}>
          <Text style={styles.filterRowTitle}>Halal Type</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {HALAL_TYPES.map(type => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.chip,
                  selectedHalalType === type.value && styles.chipActive,
                ]}
                onPress={() =>
                  setSelectedHalalType(
                    selectedHalalType === type.value ? null : type.value
                  )
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedHalalType === type.value && styles.chipTextActive,
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Price Filter Row */}
        <View style={styles.filterRowContainer}>
          <Text style={styles.filterRowTitle}>Price</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {PRICE_RANGES.map(price => (
              <TouchableOpacity
                key={price.value}
                style={[
                  styles.chip,
                  selectedPrice === price.value && styles.chipActive,
                ]}
                onPress={() =>
                  setSelectedPrice(selectedPrice === price.value ? null : price.value)
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedPrice === price.value && styles.chipTextActive,
                  ]}
                >
                  {price.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <TouchableOpacity
            style={styles.clearFiltersButton}
            onPress={handleResetFilters}
          >
            <Text style={styles.clearFiltersText}>Clear all filters</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Restaurant List */}
      {loading ? (
        <View style={styles.listContainer}>
          <FlatList
            data={[1, 2, 3, 4, 5]}
            renderItem={() => null}
            scrollEnabled={false}
            contentContainerStyle={styles.skeletonList}
            ListHeaderComponent={renderLoadingSkeleton}
          />
        </View>
      ) : error ? (
        <View style={styles.listContainer}>{renderErrorState()}</View>
      ) : restaurants.length === 0 ? (
        <View style={styles.listContainer}>{renderEmptyState()}</View>
      ) : (
        <FlatList
          data={restaurants}
          keyExtractor={item => item.id.toString()}
          renderItem={renderRestaurantCard}
          contentContainerStyle={styles.listContentContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              title="Pull to refresh"
            />
          }
          scrollIndicatorInsets={{ right: 1 }}
        />
      )}
    </SafeAreaView>
  );
}

// Helper functions
const getHalalBadgeStyle = (halalType?: string) => {
  switch (halalType) {
    case 'hand_slaughter':
      return { backgroundColor: colors.halalHand };
    case 'machine_slaughter':
      return { backgroundColor: colors.halalMachine };
    case 'halal_certified':
      return { backgroundColor: colors.halalCertified };
    case 'muslim_owned':
      return { backgroundColor: colors.halalMuslimOwned };
    default:
      return { backgroundColor: colors.textLight };
  }
};

const getHalalBadgeLabel = (halalType?: string) => {
  switch (halalType) {
    case 'hand_slaughter':
      return 'Hand';
    case 'machine_slaughter':
      return 'Machine';
    case 'halal_certified':
      return 'Certified';
    case 'muslim_owned':
      return 'Muslim';
    default:
      return 'Halal';
  }
};

const getPriceLabel = (priceRange?: number) => {
  if (!priceRange) return '';
  return '$'.repeat(priceRange);
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filtersScrollView: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterRowContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  filterRowTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipRow: {
    flexDirection: 'row',
    paddingRight: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: '#F3F4F6',
    marginRight: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.secondary,
  },
  chipTextActive: {
    color: colors.white,
  },
  clearFiltersButton: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  clearFiltersText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  listContainer: {
    flex: 1,
  },
  listContentContainer: {
    paddingHorizontal: CARD_PADDING,
    paddingVertical: spacing.lg,
    gap: spacing.lg,
  },
  restaurantCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    ...shadows.md.ios,
    elevation: shadows.md.android.elevation,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  photoContainer: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  photoPlaceholder: {
    fontSize: 32,
  },
  photoPlaceholderBox: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E5E7EB',
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  restaurantName: {
    flex: 1,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  halalBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primary,
  },
  halalBadgeText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  cuisineText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  ratingEmoji: {
    fontSize: 14,
  },
  ratingText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  errorTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  errorSubtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  retryButton: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  retryButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  skeletonList: {
    paddingHorizontal: CARD_PADDING,
    paddingVertical: spacing.lg,
    gap: spacing.lg,
  },
  skeletonCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    ...shadows.md.ios,
    elevation: shadows.md.android.elevation,
    padding: spacing.lg,
    gap: spacing.lg,
    marginBottom: spacing.md,
  },
  skeletonImage: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    backgroundColor: '#E5E7EB',
    flexShrink: 0,
  },
  skeletonLine: {
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
});
