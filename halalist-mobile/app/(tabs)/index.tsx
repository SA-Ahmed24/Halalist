/**
 * Home Screen
 * Main feed showing restaurants with hero section and scrollable cards
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Animated,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Restaurant } from '../../types';
import { colors } from '../../utils/colors';
import { restaurantService } from '../../services/restaurants';
import RestaurantCard from '../../components/RestaurantCard';
import FoodPullToRefresh from '../../components/FoodPullToRefresh';
import EmptyState from '../../components/EmptyState';
import LiveActivityFeed from '../../components/LiveActivityFeed';
import MoodCard from '../../components/MoodCard';
import StreakBadge from '../../components/StreakBadge';
import DailyChallenge from '../../components/DailyChallenge';
import PersonalizedInsight from '../../components/PersonalizedInsight';

const MOODS = [
  { id: 'hungry', label: 'Empty Stomach Hungry', icon: '😤', color: '#FF5722', friendCount: 12 },
  { id: 'date', label: 'Date Night', icon: '🌹', color: '#E91E63', friendCount: 8 },
  { id: 'budget', label: 'Budget Eats', icon: '💰', color: '#2196F3', friendCount: 15 },
  { id: 'healthy', label: 'Healthy-ish', icon: '🥗', color: '#4CAF50', friendCount: 6 },
  { id: 'quick', label: 'Quick Bite', icon: '⚡', color: colors.accent, friendCount: 20 },
  { id: 'family', label: 'Family', icon: '👨‍👩‍👧‍👦', color: '#FF9800', friendCount: 10 },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  
  // Gamification state
  const [quickPickStreak, setQuickPickStreak] = useState(5); // Example: 5 day streak
  const [dailyChallenges, setDailyChallenges] = useState([
    {
      id: '1',
      title: 'Use Quick Pick 3 times',
      description: 'Get instant recommendations',
      icon: '⚡',
      progress: 1,
      target: 3,
      reward: '🏆',
    },
    {
      id: '2',
      title: 'Discover a new cuisine',
      description: 'Try something different today',
      icon: '🌍',
      progress: 0,
      target: 1,
      reward: '⭐',
    },
    {
      id: '3',
      title: 'Like 5 restaurants',
      description: 'Build your favorites list',
      icon: '❤️',
      progress: 2,
      target: 5,
      reward: '💎',
    },
  ]);
  
  
  // Hero section animations
  const heroFadeAnim = useRef(new Animated.Value(0)).current;
  const heroSlideAnim = useRef(new Animated.Value(30)).current;
  const ctaScaleAnim = useRef(new Animated.Value(0.9)).current;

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

  useEffect(() => {
    if (!loading && restaurants.length > 0) {
      // Hero section entrance animation
      Animated.parallel([
        Animated.timing(heroFadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(heroSlideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(ctaScaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [loading, restaurants]);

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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(tabs)/quick-pick');
  };

  // Personalized insights (defined after handleQuickPickPress)
  const insights = [
    {
      id: '1',
      type: 'pattern' as const,
      icon: '📊',
      title: 'Your Pattern',
      message: 'You usually pick Mediterranean on Fridays!',
    },
    {
      id: '2',
      type: 'suggestion' as const,
      icon: '💡',
      title: 'Try Quick Pick',
      message: "You haven't used Quick Pick this week. Discover your perfect spot!",
      actionLabel: 'Quick Pick Now',
      onAction: handleQuickPickPress,
    },
  ];

  const handleMoodPress = (moodId: string) => {
    setSelectedMood(selectedMood === moodId ? null : moodId);
    // Navigate to Quick Pick with mood pre-selected
    setTimeout(() => {
      router.push('/(tabs)/quick-pick');
    }, 300);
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
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.logo}>Halalist</Text>
        <StreakBadge streak={quickPickStreak} size="small" />
      </View>

      {/* Live Activity Feed - FOMO Section */}
      <LiveActivityFeed />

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
        {refreshing && <FoodPullToRefresh refreshing={refreshing} />}

        {/* Daily Challenges Section */}
        <DailyChallenge
          challenges={dailyChallenges}
          onChallengePress={(id) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            // Handle challenge press - could navigate to relevant screen
            if (id === '1') {
              handleQuickPickPress();
            }
          }}
        />

        {/* Personalized Insights */}
        {insights.map((insight) => (
          <PersonalizedInsight key={insight.id} insight={insight} />
        ))}

        {/* Mood Selection Section */}
        <View style={styles.moodSection}>
          <Text style={styles.moodTitle}>What's the mood, Abdullah?</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.moodContainer}
          >
            {MOODS.map((mood) => (
              <MoodCard
                key={mood.id}
                mood={mood.label}
                icon={mood.icon}
                color={mood.color}
                friendCount={mood.friendCount}
                selected={selectedMood === mood.id}
                onPress={() => handleMoodPress(mood.id)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Restaurant Feed */}
        <View style={styles.feedSection}>
          <Text style={styles.sectionTitle}>Your Top Picks for Lunch</Text>
          {!restaurants || restaurants.length === 0 ? (
            <EmptyState
              icon="🍽️"
              title="No Restaurants Yet"
              message="We're working on adding more amazing halal spots near you!"
            />
          ) : (
            restaurants.map((restaurant) => (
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
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 0,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.primary,
    letterSpacing: -0.5,
  },
  scrollView: {
    flex: 1,
  },
  moodSection: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    backgroundColor: colors.white,
  },
  moodTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  moodContainer: {
    paddingRight: 20,
  },
  heroSection: {
    backgroundColor: colors.secondary,
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 8,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  heroContent: {
    padding: 32,
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 36,
    fontWeight: '900',
    color: colors.white,
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -1,
    lineHeight: 42,
  },
  heroSubtitle: {
    fontSize: 17,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 24,
    fontWeight: '500',
  },
  ctaButton: {
    backgroundColor: colors.accent,
    paddingHorizontal: 36,
    paddingVertical: 18,
    borderRadius: 20,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.secondary,
    letterSpacing: 0.5,
  },
  feedSection: {
    paddingTop: 24,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    marginHorizontal: 20,
    marginBottom: 20,
    letterSpacing: -0.5,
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
