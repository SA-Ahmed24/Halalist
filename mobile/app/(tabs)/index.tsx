import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { getRestaurants, searchRestaurants } from '../../services/restaurants';
import { Restaurant, RestaurantFilters } from '../../types/restaurant';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import FilterSheet from '../../components/restaurant/FilterSheet';
import Chip from '../../components/ui/Chip';
import {
  SearchIcon,
  FilterIcon,
  ChevronRightIcon,
  KebabIcon,
  CurryIcon,
  BurgerIcon,
  FoodPlateIcon,
} from '../../components/ui/Icons';

const QUICK_FILTERS = [
  { label: 'Middle Eastern', icon: KebabIcon },
  { label: 'Indian', icon: CurryIcon },
  { label: 'Turkish', icon: KebabIcon },
  { label: 'Pakistani', icon: CurryIcon },
  { label: 'Burgers', icon: BurgerIcon },
];

interface LocationState {
  city?: string;
  region?: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState<string | null>(null);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [currentFilters, setCurrentFilters] = useState<RestaurantFilters>({});
  const [location, setLocation] = useState<LocationState>({});
  const pulseAnim = useRef(new Animated.Value(0)).current;

  // Fetch location on mount
  useEffect(() => {
    fetchLocation();
  }, []);

  // Fetch restaurants when filters change
  useEffect(() => {
    fetchRestaurants();
  }, [currentFilters]);

  const fetchLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const result = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        // In a real app, you'd reverse geocode to get city name
        // For now, we'll use a default
        setLocation({
          city: 'Toronto',
          region: 'ON',
        });
      } else {
        setLocation({
          city: 'Toronto',
          region: 'ON',
        });
      }
    } catch (error) {
      console.error('Error fetching location:', error);
      setLocation({
        city: 'Toronto',
        region: 'ON',
      });
    }
  };

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      let filters: RestaurantFilters = { ...currentFilters };

      // Add cuisine filter if selected
      if (selectedCuisine) {
        filters.cuisine_type = selectedCuisine;
      }

      const response = await getRestaurants(filters);
      setRestaurants(Array.isArray(response) ? response : response.results || []);
    } catch (error) {
      console.error('Error fetching restaurants:', error);
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);
      if (!query.trim()) {
        fetchRestaurants();
        return;
      }

      try {
        setLoading(true);
        const response = await searchRestaurants(query, currentFilters);
        setRestaurants(Array.isArray(response) ? response : response.results || []);
      } catch (error) {
        console.error('Error searching restaurants:', error);
      } finally {
        setLoading(false);
      }
    },
    [currentFilters]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchRestaurants();
    setRefreshing(false);
  };

  const handleApplyFilters = (filters: RestaurantFilters) => {
    setCurrentFilters(filters);
    setSelectedCuisine(null); // Clear quick filter when using advanced filters
  };

  const handleRestaurantPress = (restaurantId: string) => {
    router.push(`/restaurant/${restaurantId}`);
  };

  const handleLikePress = async (restaurantId: string) => {
    // This will be connected to toggleLike service
    console.log('Like restaurant:', restaurantId);
  };

  const renderRestaurantCard = ({ item }: { item: Restaurant }) => (
    <RestaurantCard
      restaurant={item}
      onPress={() => handleRestaurantPress(item.id)}
      onLikePress={() => handleLikePress(item.id)}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <SearchIcon size={48} color={colors.textSecondary} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>No restaurants found</Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        Try adjusting your filters or search term
      </Text>
    </View>
  );

  const getCategoryIcon = (label: string) => {
    const filterItem = QUICK_FILTERS.find(f => f.label === label);
    return filterItem?.icon || FoodPlateIcon;
  };

  const renderListHeader = () => (
    <View style={styles.headerContainer}>
      {/* Bold Gradient Header */}
      <LinearGradient
        colors={[colors.primary, colors.primaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <View style={styles.headerContent}>
          <Text style={[styles.logoText, { color: colors.textInverse }]}>halalist</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textInverse }]}>
            {location.city}, {location.region}
          </Text>
        </View>
      </LinearGradient>

      {/* Call-to-Action Banner */}
      <LinearGradient
        colors={[colors.accent, colors.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.ctaBanner}
      >
        <Text style={[styles.ctaText, { color: colors.textInverse }]}>What are you craving?</Text>
      </LinearGradient>

      {/* Glass Morphism Search Bar */}
      <View style={[styles.searchBarContainer]}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark
                ? 'rgba(255,255,255,0.1)'
                : 'rgba(0,0,0,0.05)',
              borderColor: colors.inputBorder,
              borderWidth: 1,
            },
          ]}
        >
          <SearchIcon size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search restaurants..."
            placeholderTextColor={colors.inputPlaceholder}
            value={searchQuery}
            onChangeText={handleSearch}
          />
        </View>
      </View>

      {/* Category Icons Grid */}
      <View style={styles.categorySection}>
        <View style={styles.categoryHeader}>
          <Text style={[styles.categoryLabel, { color: colors.text }]}>Explore Cuisines</Text>
          <TouchableOpacity onPress={() => setFilterSheetVisible(true)}>
            <View style={styles.seeAllLink}>
              <Text style={[styles.seeAllText, { color: colors.primary }]}>See all</Text>
              <ChevronRightIcon size={16} color={colors.primary} />
            </View>
          </TouchableOpacity>
        </View>

        <FlatList
          horizontal
          data={QUICK_FILTERS}
          keyExtractor={(item) => item.label}
          renderItem={({ item }) => {
            const IconComponent = item.icon;
            const isSelected = selectedCuisine === item.label;
            return (
              <TouchableOpacity
                style={[
                  styles.categoryIcon,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.surfaceBorder,
                  },
                ]}
                onPress={() =>
                  setSelectedCuisine(selectedCuisine === item.label ? null : item.label)
                }
                activeOpacity={0.7}
              >
                <IconComponent
                  size={24}
                  color={isSelected ? colors.textInverse : colors.primary}
                />
              </TouchableOpacity>
            );
          }}
          scrollEnabled
          showsHorizontalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ width: Spacing.sm }} />}
          contentContainerStyle={styles.categoryIconsContainer}
        />
      </View>

      {/* Advanced Filters Button */}
      <TouchableOpacity
        style={[
          styles.advancedFilterButton,
          {
            backgroundColor: colors.surface,
            borderColor: colors.surfaceBorder,
          },
        ]}
        onPress={() => setFilterSheetVisible(true)}
        activeOpacity={0.7}
      >
        <FilterIcon size={18} color={colors.text} />
        <Text style={[styles.filterButtonText, { color: colors.text }]}>Advanced Filters</Text>
        <ChevronRightIcon size={18} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {loading && restaurants.length === 0 ? (
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.loader}
          />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Finding the best halal spots...
          </Text>
        </View>
      ) : (
        <FlatList
          data={restaurants}
          renderItem={renderRestaurantCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 80 + Spacing.xl },
          ]}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Filter Sheet Modal */}
      <FilterSheet
        visible={filterSheetVisible}
        onClose={() => setFilterSheetVisible(false)}
        onApply={handleApplyFilters}
        initialFilters={currentFilters}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: Spacing.lg,
  },

  headerContainer: {
    marginBottom: Spacing.lg,
  },

  gradientHeader: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
    marginBottom: Spacing.md,
  },

  headerContent: {
    alignItems: 'flex-start',
  },

  logoText: {
    fontSize: 36,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.sm,
  },

  headerSubtitle: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },

  ctaBanner: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },

  ctaText: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
    textAlign: 'center',
  },

  searchBarContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    height: 48,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    marginLeft: Spacing.sm,
    padding: 0,
  },

  categorySection: {
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },

  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },

  categoryLabel: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  seeAllLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  seeAllText: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.semiBold,
    textTransform: 'uppercase',
  },

  categoryIconsContainer: {
    paddingRight: Spacing.lg,
  },

  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginRight: Spacing.sm,
  },

  advancedFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
  },

  filterButtonText: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    marginLeft: Spacing.sm,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },

  loader: {
    marginBottom: Spacing.lg,
  },

  loadingText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },

  emptyTitle: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },

  emptySubtitle: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    textAlign: 'center',
  },
});
