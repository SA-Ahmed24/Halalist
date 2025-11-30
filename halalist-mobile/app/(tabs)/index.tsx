/**
 * Home Screen
 * Main feed showing restaurants with hero section and scrollable cards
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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Restaurant } from '../../types';
import { colors } from '../../utils/colors';
import { restaurantService } from '../../services/restaurants';
import RestaurantCard from '../../components/RestaurantCard';

export default function HomeScreen() {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRestaurants = async () => {
    try {
      const data = await restaurantService.getRestaurants();
      // Ensure data is an array
      if (Array.isArray(data)) {
        setRestaurants(data);
      } else {
        console.error('Invalid data format:', data);
        setRestaurants([]);
      }
    } catch (error: any) {
      console.error('Error loading restaurants:', error);
      Alert.alert(
        'Error',
        'Failed to load restaurants. Please try again.',
        [{ text: 'OK' }]
      );
      setRestaurants([]);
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
    router.push(`/restaurant/${restaurant.id}`);
  };

  const handleLikePress = async (restaurant: Restaurant) => {
    try {
      const result = await restaurantService.toggleLike(restaurant.id);
      // Update local state
      setRestaurants(prev =>
        prev.map(r =>
          r.id === restaurant.id
            ? { ...r, is_liked: result.is_liked }
            : r
        )
      );
    } catch (error: any) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like. Please try again.');
    }
  };

  const handleQuickPickPress = () => {
    router.push('/(tabs)/quick-pick');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading restaurants...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>Halalist</Text>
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
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>Stop scrolling, start eating</Text>
          <Text style={styles.heroSubtitle}>
            Discover halal restaurants tailored to your taste
          </Text>
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={handleQuickPickPress}
            activeOpacity={0.8}
          >
            <Text style={styles.ctaButtonText}>Find My Perfect Spot</Text>
          </TouchableOpacity>
        </View>

        {/* Restaurant Feed */}
        <View style={styles.feedSection}>
          <Text style={styles.sectionTitle}>Restaurants Near You</Text>
          {!restaurants || restaurants.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No restaurants found</Text>
            </View>
          ) : (
            restaurants.map(restaurant => (
              <RestaurantCard
                key={restaurant.id}
                restaurant={restaurant}
                onPress={() => handleRestaurantPress(restaurant)}
                onLikePress={() => handleLikePress(restaurant)}
              />
            ))
          )}
        </View>
      </ScrollView>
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
  header: {
    backgroundColor: colors.white,
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logo: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1,
  },
  scrollView: {
    flex: 1,
  },
  heroSection: {
    backgroundColor: colors.secondary,
    padding: 24,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    textAlign: 'center',
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 16,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: 20,
  },
  ctaButton: {
    backgroundColor: colors.accent,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  ctaButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
  },
  feedSection: {
    paddingTop: 24,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
});
