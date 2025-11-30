/**
 * Search/Browse Screen
 * Search and filter restaurants by cuisine, halal type, price range
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Restaurant } from '../../types';
import { colors } from '../../utils/colors';
import { restaurantService, RestaurantFilters } from '../../services/restaurants';
import RestaurantCard from '../../components/RestaurantCard';

const HALAL_TYPES = [
  { value: 'hand_slaughter', label: 'Hand Slaughter' },
  { value: 'machine_slaughter', label: 'Machine Slaughter' },
  { value: 'halal_certified', label: 'Halal Certified' },
  { value: 'muslim_owned', label: 'Muslim Owned' },
];

const CUISINE_TYPES = [
  'Pakistani', 'Indian', 'Turkish', 'Lebanese', 'Middle Eastern',
  'Mediterranean', 'Afghan', 'Korean', 'Egyptian', 'American',
];

const PRICE_RANGES = [
  { value: 1, label: '$' },
  { value: 2, label: '$$' },
  { value: 3, label: '$$$' },
  { value: 4, label: '$$$$' },
];

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<RestaurantFilters>({});

  useEffect(() => {
    loadRestaurants();
  }, [filters]);

  const loadRestaurants = async () => {
    setLoading(true);
    try {
      const data = await restaurantService.getRestaurants(filters);
      // Ensure data is an array
      if (Array.isArray(data)) {
        setRestaurants(data);
      } else {
        console.error('Invalid data format:', data);
        setRestaurants([]);
      }
    } catch (error: any) {
      console.error('Error loading restaurants:', error);
      Alert.alert('Error', 'Failed to load restaurants.');
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setFilters(prev => ({ ...prev, search: searchQuery || undefined }));
  };

  const handleFilterChange = (type: 'cuisine' | 'halal_type' | 'price_range', value: any) => {
    setFilters(prev => {
      const newFilters = { ...prev };
      if (type === 'cuisine') {
        newFilters.cuisine = newFilters.cuisine === value ? undefined : value;
      } else if (type === 'halal_type') {
        newFilters.halal_type = newFilters.halal_type === value ? undefined : value;
      } else if (type === 'price_range') {
        newFilters.price_range = newFilters.price_range === value ? undefined : value;
      }
      return newFilters;
    });
  };

  const handleRestaurantPress = (restaurant: Restaurant) => {
    router.push(`/restaurant/${restaurant.id}`);
  };

  const handleLikePress = async (restaurant: Restaurant) => {
    try {
      const result = await restaurantService.toggleLike(restaurant.id);
      setRestaurants(prev =>
        prev.map(r =>
          r.id === restaurant.id
            ? { ...r, is_liked: result.is_liked }
            : r
        )
      );
    } catch (error: any) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like.');
    }
  };

  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  const hasActiveFilters = filters.cuisine || filters.halal_type || filters.price_range || filters.search;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search restaurants..."
          placeholderTextColor={colors.textLight}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearch}
        >
          <Text style={styles.searchButtonText}>🔍</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        {/* Cuisine Filter */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Cuisine</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            {CUISINE_TYPES.map(cuisine => (
              <TouchableOpacity
                key={cuisine}
                style={[
                  styles.filterChip,
                  filters.cuisine === cuisine && styles.filterChipActive,
                ]}
                onPress={() => handleFilterChange('cuisine', cuisine)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    filters.cuisine === cuisine && styles.filterChipTextActive,
                  ]}
                >
                  {cuisine}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Halal Type Filter */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Halal Type</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            {HALAL_TYPES.map(type => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.filterChip,
                  filters.halal_type === type.value && styles.filterChipActive,
                ]}
                onPress={() => handleFilterChange('halal_type', type.value)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    filters.halal_type === type.value && styles.filterChipTextActive,
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Price Range Filter */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Price Range</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            {PRICE_RANGES.map(range => (
              <TouchableOpacity
                key={range.value}
                style={[
                  styles.filterChip,
                  filters.price_range === range.value && styles.filterChipActive,
                ]}
                onPress={() => handleFilterChange('price_range', range.value)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    filters.price_range === range.value && styles.filterChipTextActive,
                  ]}
                >
                  {range.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Clear Filters Button */}
      {hasActiveFilters && (
        <TouchableOpacity
          style={styles.clearButton}
          onPress={clearFilters}
        >
          <Text style={styles.clearButtonText}>Clear Filters</Text>
        </TouchableOpacity>
      )}

      {/* Results */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={restaurants}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => (
            <RestaurantCard
              restaurant={item}
              onPress={() => handleRestaurantPress(item)}
              onLikePress={() => handleLikePress(item)}
            />
          )}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 20 }]}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No restaurants found</Text>
              <Text style={styles.emptySubtext}>
                Try adjusting your filters or search query
              </Text>
            </View>
          }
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
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    height: 48,
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchButton: {
    width: 48,
    height: 48,
    backgroundColor: colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  searchButtonText: {
    fontSize: 20,
  },
  filterContainer: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 12,
  },
  filterSection: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  filterChipsRow: {
    flexDirection: 'row',
    paddingRight: 16,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginRight: 8,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  filterChipTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  clearButton: {
    padding: 12,
    alignItems: 'center',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  listContent: {
    paddingTop: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    padding: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
