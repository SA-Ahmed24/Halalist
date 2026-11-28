/**
 * Dashboard - Restaurant Analytics Overview Screen
 * Shows key metrics, 7-day chart, top dishes, and trend alerts
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { analyticsService } from '../../services/analytics';
import { DashboardOverview, DailyMetric } from '../../types';

const screenWidth = Dimensions.get('window').width;

export default function DashboardScreen() {
  const router = useRouter();

  const [dashboards, setDashboards] = useState<DashboardOverview[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<number | null>(null);
  const [selectedDashboard, setSelectedDashboard] = useState<DashboardOverview | null>(null);
  const [dailyMetrics, setDailyMetrics] = useState<DailyMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadDashboards();
    }, [])
  );

  const loadDashboards = async () => {
    setLoading(true);
    try {
      const data = await analyticsService.getDashboard();
      setDashboards(data);
      if (data.length > 0) {
        const firstRestaurant = data[0];
        setSelectedRestaurantId(firstRestaurant.restaurant_id);
        setSelectedDashboard(firstRestaurant);
        await loadDailyMetrics(firstRestaurant.restaurant_id);
      }
    } catch (error) {
      console.error('Error loading dashboards:', error);
      Alert.alert('Error', 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const loadDailyMetrics = async (restaurantId: number) => {
    try {
      const today = new Date();
      const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

      const from = sevenDaysAgo.toISOString().split('T')[0];
      const to = today.toISOString().split('T')[0];

      const metrics = await analyticsService.getMetrics(restaurantId, from, to);
      setDailyMetrics(metrics.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
    } catch (error) {
      console.error('Error loading daily metrics:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadDashboards();
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleRestaurantSelect = async (dashboard: DashboardOverview) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRestaurantId(dashboard.restaurant_id);
    setSelectedDashboard(dashboard);
    await loadDailyMetrics(dashboard.restaurant_id);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const getChangeColor = (change: number): string => {
    return change >= 0 ? colors.success : colors.error;
  };

  const getChangeIcon = (change: number): string => {
    return change >= 0 ? '↑' : '↓';
  };

  const getMaxMetricValue = (): number => {
    if (dailyMetrics.length === 0) return 100;
    return Math.max(...dailyMetrics.map((m) => m.views));
  };

  const renderMetricCard = (label: string, value: number, change: number, icon: string) => (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricValueRow}>
        <Text style={styles.metricValue}>{formatNumber(value)}</Text>
        <View style={[styles.changeIndicator, { backgroundColor: getChangeColor(change) }]}>
          <Text style={styles.changeIcon}>{getChangeIcon(change)}</Text>
          <Text style={styles.changePercent}>{Math.abs(change)}%</Text>
        </View>
      </View>
    </View>
  );

  const renderBarChart = () => {
    const maxValue = getMaxMetricValue();
    const chartPadding = 40;
    const chartWidth = screenWidth - spacing.lg * 2 - chartPadding;
    const barWidth = Math.max(20, chartWidth / Math.max(dailyMetrics.length, 1));

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>7-Day Views Trend</Text>
        <View style={styles.chart}>
          {dailyMetrics.length === 0 ? (
            <Text style={styles.chartEmpty}>No data available</Text>
          ) : (
            <View style={styles.barsContainer}>
              {dailyMetrics.map((metric, index) => {
                const height = (metric.views / maxValue) * 120 || 5;
                const date = new Date(metric.date);
                const dayLabel = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];

                return (
                  <View key={index} style={styles.barWrapper}>
                    <View
                      style={[
                        styles.bar,
                        { height: Math.max(height, 5) },
                      ]}
                    />
                    <Text style={styles.barLabel}>{dayLabel}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderTopDishes = () => {
    if (!selectedDashboard || selectedDashboard.top_dishes.length === 0) {
      return null;
    }

    return (
      <TouchableOpacity
        style={styles.sectionCard}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push(`/dashboard/dishes?restaurantId=${selectedRestaurantId}`);
        }}
        activeOpacity={0.7}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Dishes</Text>
          <Text style={styles.sectionLink}>View All →</Text>
        </View>
        {selectedDashboard.top_dishes.slice(0, 3).map((dish, index) => (
          <View key={index} style={[styles.dishRow, index < 2 && styles.dishRowBorder]}>
            <View style={styles.dishRank}>
              <Text style={styles.rankNumber}>{index + 1}</Text>
            </View>
            <View style={styles.dishInfo}>
              <Text style={styles.dishName}>{dish.dish_name}</Text>
              <Text style={styles.dishOrders}>{dish.order_count} orders</Text>
            </View>
            <Text style={styles.dishRevenue}>${dish.total_revenue.toFixed(0)}</Text>
          </View>
        ))}
      </TouchableOpacity>
    );
  };

  const renderTrendAlerts = () => {
    if (!selectedDashboard || selectedDashboard.recent_trends.length === 0) {
      return null;
    }

    const getTrendColor = (trendType: string) => {
      switch (trendType) {
        case 'rising':
          return colors.success;
        case 'falling':
          return colors.error;
        case 'stable':
          return colors.textSecondary;
        case 'mixed':
          return colors.trending;
        default:
          return colors.info;
      }
    };

    return (
      <TouchableOpacity
        style={styles.sectionCard}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push(`/dashboard/trends?restaurantId=${selectedRestaurantId}`);
        }}
        activeOpacity={0.7}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Trend Alerts</Text>
          <Text style={styles.sectionLink}>View All →</Text>
        </View>
        {selectedDashboard.recent_trends.slice(0, 3).map((trend, index) => (
          <View key={index} style={[styles.trendRow, index < 2 && styles.trendRowBorder]}>
            <View style={styles.trendContent}>
              <Text style={styles.trendKeyword}>{trend.keyword}</Text>
              <View style={styles.trendBadge}>
                <View
                  style={[
                    styles.trendDot,
                    { backgroundColor: getTrendColor(trend.trend_type) },
                  ]}
                />
                <Text style={styles.trendType}>{trend.trend_type}</Text>
              </View>
            </View>
            <Text style={styles.trendMentions}>{trend.mention_count}</Text>
          </View>
        ))}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (dashboards.length === 0 || !selectedDashboard) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Restaurant Dashboard</Text>
        </View>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>No Restaurants</Text>
          <Text style={styles.emptySubtitle}>Add a restaurant to see analytics</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Restaurant Dashboard</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Restaurant Selector */}
        {dashboards.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.restaurantSelector}
            contentContainerStyle={styles.restaurantSelectorContent}
          >
            {dashboards.map((dashboard) => (
              <TouchableOpacity
                key={dashboard.restaurant_id}
                style={[
                  styles.restaurantTab,
                  selectedRestaurantId === dashboard.restaurant_id && styles.restaurantTabActive,
                ]}
                onPress={() => handleRestaurantSelect(dashboard)}
              >
                <Text
                  style={[
                    styles.restaurantTabText,
                    selectedRestaurantId === dashboard.restaurant_id &&
                      styles.restaurantTabTextActive,
                  ]}
                >
                  {dashboard.restaurant_name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricsRow}>
            {renderMetricCard('Total Views', selectedDashboard.total_views, selectedDashboard.view_change_pct, '👁')}
            {renderMetricCard('Direction Clicks', selectedDashboard.total_clicks, selectedDashboard.click_change_pct, '📍')}
          </View>
          <View style={styles.metricsRow}>
            {renderMetricCard('Likes', selectedDashboard.total_likes, 0, '❤')}
            {renderMetricCard('Outings', selectedDashboard.total_outings, 0, '🍽')}
          </View>
        </View>

        {/* 7-Day Chart */}
        {renderBarChart()}

        {/* Top Dishes Section */}
        {renderTopDishes()}

        {/* Trend Alerts Section */}
        {renderTrendAlerts()}

        {/* View Detailed Sections */}
        <View style={styles.detailedLinksContainer}>
          <TouchableOpacity
            style={styles.detailedLink}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push(`/dashboard/metrics?restaurantId=${selectedRestaurantId}`);
            }}
          >
            <Text style={styles.detailedLinkText}>View Detailed Metrics →</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.detailedLink}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push(`/dashboard/demographics?restaurantId=${selectedRestaurantId}`);
            }}
          >
            <Text style={styles.detailedLinkText}>View Demographics →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  emptySubtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  restaurantSelector: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  restaurantSelectorContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  restaurantTab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginRight: spacing.md,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
  },
  restaurantTabActive: {
    backgroundColor: colors.primary,
  },
  restaurantTabText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  restaurantTabTextActive: {
    color: colors.white,
  },
  metricsGrid: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    ...theme.shadows.md.ios,
    elevation: theme.shadows.md.android.elevation,
  },
  metricLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  changeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  changeIcon: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  changePercent: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  chartContainer: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    ...theme.shadows.md.ios,
    elevation: theme.shadows.md.android.elevation,
  },
  chartTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  chart: {
    height: 180,
    justifyContent: 'flex-end',
  },
  chartEmpty: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 150,
  },
  barWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    width: 20,
    backgroundColor: colors.primary,
    borderTopLeftRadius: borderRadius.sm,
    borderTopRightRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  barLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },
  sectionCard: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    ...theme.shadows.md.ios,
    elevation: theme.shadows.md.android.elevation,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  sectionLink: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  dishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  dishRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dishRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  rankNumber: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  dishInfo: {
    flex: 1,
  },
  dishName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dishOrders: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  dishRevenue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  trendRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  trendContent: {
    flex: 1,
  },
  trendKeyword: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  trendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  trendType: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  trendMentions: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  detailedLinksContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  detailedLink: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailedLinkText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
    textAlign: 'center',
  },
});
