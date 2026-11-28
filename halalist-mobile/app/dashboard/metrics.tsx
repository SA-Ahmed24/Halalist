/**
 * Metrics Detail Screen - Time-series daily metrics with date range selector
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { analyticsService } from '../../services/analytics';
import { DailyMetric } from '../../types';

type DateRangeType = '7d' | '30d' | '90d';

export default function MetricsScreen() {
  const router = useRouter();
  const { restaurantId } = useLocalSearchParams<{ restaurantId: string }>();

  const [metrics, setMetrics] = useState<DailyMetric[]>([]);
  const [dateRange, setDateRange] = useState<DateRangeType>('7d');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (restaurantId) {
      loadMetrics();
    }
  }, [restaurantId, dateRange]);

  const getDaysCount = (): number => {
    switch (dateRange) {
      case '7d':
        return 7;
      case '30d':
        return 30;
      case '90d':
        return 90;
      default:
        return 7;
    }
  };

  const loadMetrics = async () => {
    if (!restaurantId) return;

    setLoading(true);
    try {
      const today = new Date();
      const daysCount = getDaysCount();
      const fromDate = new Date(today.getTime() - daysCount * 24 * 60 * 60 * 1000);

      const from = fromDate.toISOString().split('T')[0];
      const to = today.toISOString().split('T')[0];

      const data = await analyticsService.getMetrics(parseInt(restaurantId), from, to);
      setMetrics(data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    } catch (error) {
      console.error('Error loading metrics:', error);
      Alert.alert('Error', 'Failed to load metrics.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadMetrics();
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleDateRangeSelect = (range: DateRangeType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDateRange(range);
  };

  const calculateTotals = () => {
    if (metrics.length === 0) {
      return {
        totalViews: 0,
        totalClicks: 0,
        totalLikes: 0,
        totalOutings: 0,
      };
    }

    return {
      totalViews: metrics.reduce((sum, m) => sum + m.views, 0),
      totalClicks: metrics.reduce((sum, m) => sum + m.direction_clicks, 0),
      totalLikes: metrics.reduce((sum, m) => sum + (m.likes_gained - m.likes_lost), 0),
      totalOutings: metrics.reduce((sum, m) => sum + m.outings, 0),
    };
  };

  const calculateAverages = (total: number, count: number): number => {
    return count > 0 ? Math.round(total / count) : 0;
  };

  const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(0)}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
    });
  };

  const totals = calculateTotals();
  const avgViews = calculateAverages(totals.totalViews, metrics.length);
  const avgClicks = calculateAverages(totals.totalClicks, metrics.length);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detailed Metrics</Text>
      </View>

      {/* Date Range Selector */}
      <View style={styles.dateRangeContainer}>
        <TouchableOpacity
          style={[styles.dateRangeButton, dateRange === '7d' && styles.dateRangeButtonActive]}
          onPress={() => handleDateRangeSelect('7d')}
        >
          <Text
            style={[
              styles.dateRangeText,
              dateRange === '7d' && styles.dateRangeTextActive,
            ]}
          >
            7D
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dateRangeButton, dateRange === '30d' && styles.dateRangeButtonActive]}
          onPress={() => handleDateRangeSelect('30d')}
        >
          <Text
            style={[
              styles.dateRangeText,
              dateRange === '30d' && styles.dateRangeTextActive,
            ]}
          >
            30D
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dateRangeButton, dateRange === '90d' && styles.dateRangeButtonActive]}
          onPress={() => handleDateRangeSelect('90d')}
        >
          <Text
            style={[
              styles.dateRangeText,
              dateRange === '90d' && styles.dateRangeTextActive,
            ]}
          >
            90D
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          {/* Summary Section */}
          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Views</Text>
              <Text style={styles.summaryValue}>{totals.totalViews.toLocaleString()}</Text>
              <Text style={styles.summaryAvg}>Avg: {avgViews}/day</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Clicks</Text>
              <Text style={styles.summaryValue}>{totals.totalClicks.toLocaleString()}</Text>
              <Text style={styles.summaryAvg}>Avg: {avgClicks}/day</Text>
            </View>
          </View>

          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Likes</Text>
              <Text style={styles.summaryValue}>{totals.totalLikes.toLocaleString()}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Outings</Text>
              <Text style={styles.summaryValue}>{totals.totalOutings.toLocaleString()}</Text>
            </View>
          </View>

          {/* Daily Metrics List */}
          {metrics.length === 0 ? (
            <View style={styles.centerContainer}>
              <Text style={styles.emptyTitle}>No Data</Text>
              <Text style={styles.emptySubtitle}>No metrics available for this period</Text>
            </View>
          ) : (
            <FlatList
              data={metrics}
              renderItem={({ item }) => (
                <View style={styles.metricRow}>
                  <View style={styles.dateSection}>
                    <Text style={styles.dateText}>{formatDate(item.date)}</Text>
                  </View>
                  <View style={styles.metricsSection}>
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>Views</Text>
                      <Text style={styles.metricValue}>{item.views}</Text>
                    </View>
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>Clicks</Text>
                      <Text style={styles.metricValue}>{item.direction_clicks}</Text>
                    </View>
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>Likes</Text>
                      <Text style={[styles.metricValue, styles.likeValue]}>
                        {item.likes_gained - item.likes_lost > 0 ? '+' : ''}{item.likes_gained - item.likes_lost}
                      </Text>
                    </View>
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>Outings</Text>
                      <Text style={styles.metricValue}>{item.outings}</Text>
                    </View>
                  </View>
                </View>
              )}
              keyExtractor={(item) => item.date}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
              showsVerticalScrollIndicator={false}
            />
          )}
        </>
      )}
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
    marginRight: spacing.lg,
  },
  headerTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.white,
  },
  dateRangeButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  dateRangeButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dateRangeText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  dateRangeTextActive: {
    color: colors.white,
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    ...theme.shadows.sm.ios,
    elevation: theme.shadows.sm.android.elevation,
  },
  summaryLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  summaryValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  summaryAvg: {
    fontSize: fontSize.xs,
    color: colors.textLight,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
  },
  metricRow: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...theme.shadows.sm.ios,
    elevation: theme.shadows.sm.android.elevation,
  },
  dateSection: {
    flex: 0.25,
  },
  dateText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  metricsSection: {
    flex: 0.75,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  metricValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  likeValue: {
    color: colors.primary,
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
});
