/**
 * Dishes Screen - Ranked list of dishes by order count or revenue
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
import { DishInsight } from '../../types';

type SortType = 'orders' | 'revenue';

export default function DishesScreen() {
  const router = useRouter();
  const { restaurantId } = useLocalSearchParams<{ restaurantId: string }>();

  const [dishes, setDishes] = useState<DishInsight[]>([]);
  const [sortBy, setSortBy] = useState<SortType>('orders');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (restaurantId) {
      loadDishes();
    }
  }, [restaurantId, sortBy]);

  const loadDishes = async () => {
    if (!restaurantId) return;

    setLoading(true);
    try {
      const data = await analyticsService.getDishes(parseInt(restaurantId));

      let sortedData = [...data];
      if (sortBy === 'orders') {
        sortedData.sort((a, b) => b.order_count - a.order_count);
      } else {
        sortedData.sort((a, b) => b.total_revenue - a.total_revenue);
      }

      setDishes(sortedData);
    } catch (error) {
      console.error('Error loading dishes:', error);
      Alert.alert('Error', 'Failed to load dishes.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadDishes();
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSortChange = (sort: SortType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSortBy(sort);
  };

  const getRankColor = (rank: number): string => {
    switch (rank) {
      case 1:
        return '#FFD700'; // Gold
      case 2:
        return '#C0C0C0'; // Silver
      case 3:
        return '#CD7F32'; // Bronze
      default:
        return colors.primary;
    }
  };

  const getRankLabel = (rank: number): string => {
    switch (rank) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return `${rank}`;
    }
  };

  const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Top Dishes</Text>
      </View>

      {/* Sort Toggle */}
      <View style={styles.sortContainer}>
        <Text style={styles.sortLabel}>Sort by:</Text>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'orders' && styles.sortButtonActive]}
          onPress={() => handleSortChange('orders')}
        >
          <Text
            style={[
              styles.sortButtonText,
              sortBy === 'orders' && styles.sortButtonTextActive,
            ]}
          >
            Orders
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'revenue' && styles.sortButtonActive]}
          onPress={() => handleSortChange('revenue')}
        >
          <Text
            style={[
              styles.sortButtonText,
              sortBy === 'revenue' && styles.sortButtonTextActive,
            ]}
          >
            Revenue
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : dishes.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>No Dishes</Text>
          <Text style={styles.emptySubtitle}>No dish data available</Text>
        </View>
      ) : (
        <FlatList
          data={dishes}
          renderItem={({ item, index }) => {
            const rank = index + 1;
            const isTopThree = rank <= 3;

            return (
              <View
                style={[
                  styles.dishCard,
                  isTopThree && styles.dishCardTopThree,
                ]}
              >
                <View style={styles.rankSection}>
                  <View
                    style={[
                      styles.rankBadge,
                      { backgroundColor: getRankColor(rank) + '33' },
                    ]}
                  >
                    <Text style={[styles.rankText, { color: getRankColor(rank) }]}>
                      {getRankLabel(rank)}
                    </Text>
                  </View>
                </View>

                <View style={styles.dishContent}>
                  <Text style={styles.dishName} numberOfLines={2}>
                    {item.dish_name}
                  </Text>
                  <View style={styles.dishMeta}>
                    <View style={styles.metaItem}>
                      <Text style={styles.metaLabel}>Orders</Text>
                      <Text style={styles.metaValue}>{item.order_count}</Text>
                    </View>
                    <View style={styles.metaDivider} />
                    <View style={styles.metaItem}>
                      <Text style={styles.metaLabel}>Avg Group</Text>
                      <Text style={styles.metaValue}>{item.avg_group_size.toFixed(1)}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.revenueSection}>
                  <Text style={styles.revenueLabel}>Revenue</Text>
                  <Text style={styles.revenueValue}>
                    {formatCurrency(item.total_revenue)}
                  </Text>
                </View>
              </View>
            );
          }}
          keyExtractor={(item) => item.dish_name}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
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
  sortContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    backgroundColor: colors.white,
    gap: spacing.md,
  },
  sortLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  sortButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  sortButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  sortButtonTextActive: {
    color: colors.white,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
  },
  dishCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...theme.shadows.sm.ios,
    elevation: theme.shadows.sm.android.elevation,
  },
  dishCardTopThree: {
    borderWidth: 1,
    borderColor: colors.accent,
  },
  rankSection: {
    marginRight: spacing.lg,
  },
  rankBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  dishContent: {
    flex: 1,
  },
  dishName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  dishMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  metaItem: {
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  metaValue: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  metaDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  revenueSection: {
    marginLeft: spacing.lg,
    alignItems: 'flex-end',
  },
  revenueLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  revenueValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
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
