import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Colors, Fonts, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import {
  getDashboardOverview,
  getTopDishes,
  getCustomerDemographics,
} from '../../services/dashboard';
import {
  DashboardOverview,
  DishPopularity,
  CustomerDemographics,
} from '../../types/dashboard';

const { width: screenWidth } = Dimensions.get('window');

export default function DashboardScreen() {
  const router = useRouter();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [dishes, setDishes] = useState<DishPopularity | null>(null);
  const [demographics, setDemographics] = useState<CustomerDemographics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [restaurantName, setRestaurantName] = useState('');
  const [subscriptionTier, setSubscriptionTier] = useState('');

  // Load dashboard data
  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);

      // Load restaurant info from storage
      const storedName = await SecureStore.getItemAsync('owner_restaurant_id');
      const storedTier = await SecureStore.getItemAsync('subscription_tier');

      if (storedName) setRestaurantName(storedName);
      if (storedTier) setSubscriptionTier(storedTier);

      // Fetch all data in parallel
      const [overviewData, dishesData, demographicsData] = await Promise.all([
        getDashboardOverview(),
        getTopDishes(),
        getCustomerDemographics(),
      ]);

      setOverview(overviewData);
      setDishes(dishesData);
      setDemographics(demographicsData);
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error || 'Failed to load dashboard data';
      Alert.alert('Error', errorMessage);

      // If 403, user is not authenticated
      if (error.response?.status === 403) {
        router.replace('/dashboard/login');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  // Load data on component focus
  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDashboardData();
  }, [loadDashboardData]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.secondary} />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header Section */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <View style={styles.subscriptionBadge}>
            <Text style={styles.subscriptionText}>
              {subscriptionTier === 'premium' ? '⭐ Premium' : 'Basic'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => {
            SecureStore.deleteItemAsync('access_token');
            SecureStore.deleteItemAsync('refresh_token');
            router.replace('/dashboard/login');
          }}
          style={styles.logoutButton}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsGrid}>
        <StatCard
          label="Total Views"
          value={overview?.total_views || 0}
          trend={overview?.views_trend || 0}
          icon="👁️"
        />
        <StatCard
          label="Direction Clicks"
          value={overview?.direction_clicks || 0}
          trend={overview?.clicks_trend || 0}
          icon="📍"
        />
        <StatCard
          label="Total Likes"
          value={overview?.total_likes || 0}
          trend={overview?.likes_trend || 0}
          icon="❤️"
        />
        <StatCard
          label="Outing Bookings"
          value={overview?.outing_bookings || 0}
          trend={overview?.bookings_trend || 0}
          icon="📅"
        />
      </View>

      {/* Traffic Chart - Last 7 Days */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Traffic (Last 7 Days)</Text>
        <View style={styles.chartContainer}>
          {overview?.daily_metrics.slice(-7).map((metric, index) => {
            const maxViews = Math.max(
              ...overview.daily_metrics.slice(-7).map((m) => m.views || 0)
            );
            const barHeight = maxViews > 0 ? (metric.views / maxViews) * 120 : 10;

            return (
              <View key={index} style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      backgroundColor: Colors.primary,
                    },
                  ]}
                />
                <Text style={styles.barLabel}>
                  {new Date(metric.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Top Dishes Section */}
      {dishes && dishes.top_dishes.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Dishes</Text>
          <View style={styles.dishesContainer}>
            {dishes.top_dishes.slice(0, 10).map((dish, index) => (
              <View key={index} style={styles.dishItem}>
                <View style={styles.dishRank}>
                  <Text style={styles.dishRankText}>{dish.rank}</Text>
                </View>
                <View style={styles.dishInfo}>
                  <Text style={styles.dishName} numberOfLines={1}>
                    {dish.name}
                  </Text>
                  <Text style={styles.dishMetrics}>
                    {dish.order_count} orders • ${dish.total_revenue.toFixed(2)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Customer Insights Section */}
      {demographics && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Insights</Text>

          {/* Cuisine Preferences */}
          {demographics.cuisine_preferences.length > 0 && (
            <View style={styles.insightSubsection}>
              <Text style={styles.subsectionTitle}>Cuisine Preferences</Text>
              {demographics.cuisine_preferences.slice(0, 5).map((pref, index) => (
                <View key={index} style={styles.barItemContainer}>
                  <Text style={styles.barItemLabel}>{pref.cuisine}</Text>
                  <View style={styles.barItemBackground}>
                    <View
                      style={[
                        styles.barItemFill,
                        {
                          width: `${pref.percentage}%`,
                          backgroundColor: Colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.barItemValue}>{pref.percentage.toFixed(1)}%</Text>
                </View>
              ))}
            </View>
          )}

          {/* Visit Frequency */}
          {demographics.visit_frequency.length > 0 && (
            <View style={[styles.insightSubsection, { marginTop: Spacing.lg }]}>
              <Text style={styles.subsectionTitle}>Visit Frequency</Text>
              {demographics.visit_frequency.map((freq, index) => (
                <View key={index} style={styles.frequencyItem}>
                  <View style={styles.frequencyContent}>
                    <Text style={styles.frequencyLabel}>{freq.frequency_range}</Text>
                    <Text style={styles.frequencyCount}>{freq.count} customers</Text>
                  </View>
                  <Text style={styles.frequencyPercentage}>
                    {freq.percentage.toFixed(1)}%
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Footer Spacing */}
      <View style={{ height: Spacing.xxl }} />
    </ScrollView>
  );
}

/**
 * Stat Card Component
 */
interface StatCardProps {
  label: string;
  value: number;
  trend: number;
  icon: string;
}

function StatCard({ label, value, trend, icon }: StatCardProps) {
  const isPositive = trend >= 0;
  const trendColor = isPositive ? Colors.success : Colors.error;
  const trendSymbol = isPositive ? '↑' : '↓';

  return (
    <View style={styles.statCard}>
      <View style={styles.statHeader}>
        <Text style={styles.statIcon}>{icon}</Text>
        <Text style={[styles.statTrend, { color: trendColor }]}>
          {trendSymbol} {Math.abs(trend).toFixed(1)}%
        </Text>
      </View>
      <Text style={styles.statValue}>{value.toLocaleString()}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.outfit.regular,
    color: Colors.textSecondary,
  },
  header: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
    color: Colors.surface,
    marginBottom: Spacing.sm,
  },
  subscriptionBadge: {
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    alignSelf: 'flex-start',
  },
  subscriptionText: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.surface,
  },
  logoutButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.surface,
  },
  logoutText: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.surface,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  statIcon: {
    fontSize: 24,
  },
  statTrend: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
  },
  statValue: {
    fontSize: 24,
    fontFamily: Fonts.outfit.bold,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: Fonts.outfit.regular,
    color: Colors.textSecondary,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 140,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  barContainer: {
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    width: '70%',
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  barLabel: {
    fontSize: 10,
    fontFamily: Fonts.outfit.regular,
    color: Colors.textSecondary,
  },
  dishesContainer: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  dishItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dishRank: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  dishRankText: {
    color: Colors.surface,
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
  dishInfo: {
    flex: 1,
  },
  dishName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  dishMetrics: {
    fontSize: 12,
    fontFamily: Fonts.outfit.regular,
    color: Colors.textSecondary,
  },
  insightSubsection: {
    marginBottom: Spacing.lg,
  },
  subsectionTitle: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.secondary,
    marginBottom: Spacing.md,
  },
  barItemContainer: {
    marginBottom: Spacing.md,
  },
  barItemLabel: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  barItemBackground: {
    height: 20,
    backgroundColor: Colors.border,
    borderRadius: BorderRadius.sm,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  barItemFill: {
    height: '100%',
    borderRadius: BorderRadius.sm,
  },
  barItemValue: {
    fontSize: 11,
    fontFamily: Fonts.outfit.regular,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    textAlign: 'right',
  },
  frequencyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  frequencyContent: {
    flex: 1,
  },
  frequencyLabel: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  frequencyCount: {
    fontSize: 12,
    fontFamily: Fonts.outfit.regular,
    color: Colors.textSecondary,
  },
  frequencyPercentage: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: Colors.primary,
    minWidth: 50,
    textAlign: 'right',
  },
});
