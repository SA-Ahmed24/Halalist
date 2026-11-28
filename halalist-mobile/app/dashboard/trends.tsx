/**
 * Trends Screen - Trending keywords and topic alerts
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
import { TrendAlert } from '../../types';

type TrendSourceFilter = 'all' | 'twitter' | 'tiktok' | 'instagram' | 'google_trends';

export default function TrendsScreen() {
  const router = useRouter();
  const { restaurantId } = useLocalSearchParams<{ restaurantId: string }>();

  const [allTrends, setAllTrends] = useState<TrendAlert[]>([]);
  const [filteredTrends, setFilteredTrends] = useState<TrendAlert[]>([]);
  const [sourceFilter, setSourceFilter] = useState<TrendSourceFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (restaurantId) {
      loadTrends();
    }
  }, [restaurantId]);

  useEffect(() => {
    applyFilter();
  }, [sourceFilter, allTrends]);

  const loadTrends = async () => {
    if (!restaurantId) return;

    setLoading(true);
    try {
      const data = await analyticsService.getTrends(parseInt(restaurantId));
      setAllTrends(data);
    } catch (error) {
      console.error('Error loading trends:', error);
      Alert.alert('Error', 'Failed to load trends.');
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = () => {
    if (sourceFilter === 'all') {
      setFilteredTrends(allTrends);
    } else {
      setFilteredTrends(
        allTrends.filter((trend) => trend.source.toLowerCase() === sourceFilter)
      );
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadTrends();
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSourceFilter = (source: TrendSourceFilter) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSourceFilter(source);
  };

  const getTrendColor = (trendType: string): string => {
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

  const getTrendIcon = (trendType: string): string => {
    switch (trendType) {
      case 'rising':
        return '📈';
      case 'falling':
        return '📉';
      case 'stable':
        return '➡️';
      case 'mixed':
        return '↕️';
      default:
        return '•';
    }
  };

  const getSourceIcon = (source: string): string => {
    const sourceLower = source.toLowerCase();
    if (sourceLower.includes('twitter')) return '𝕏';
    if (sourceLower.includes('tiktok')) return '🎵';
    if (sourceLower.includes('instagram')) return '📷';
    if (sourceLower.includes('google')) return '🔍';
    return '📱';
  };

  const getSentimentColor = (sentiment: number): string => {
    // sentiment_score likely ranges from -1 to 1
    if (sentiment > 0.3) return colors.success;
    if (sentiment < -0.3) return colors.error;
    return colors.textSecondary;
  };

  const formatSentiment = (sentiment: number): string => {
    if (sentiment > 0) return `+${sentiment.toFixed(2)}`;
    return sentiment.toFixed(2);
  };

  const renderSentimentBar = (sentiment: number) => {
    const normalizedSentiment = (sentiment + 1) / 2; // Normalize -1 to 1 -> 0 to 1
    const percentage = Math.max(0, Math.min(100, normalizedSentiment * 100));

    return (
      <View style={styles.sentimentBar}>
        <View
          style={[
            styles.sentimentFill,
            {
              width: `${percentage}%`,
              backgroundColor: getSentimentColor(sentiment),
            },
          ]}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trend Alerts</Text>
      </View>

      {/* Source Filter */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            sourceFilter === 'all' && styles.filterButtonActive,
          ]}
          onPress={() => handleSourceFilter('all')}
        >
          <Text
            style={[
              styles.filterButtonText,
              sourceFilter === 'all' && styles.filterButtonTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            sourceFilter === 'twitter' && styles.filterButtonActive,
          ]}
          onPress={() => handleSourceFilter('twitter')}
        >
          <Text
            style={[
              styles.filterButtonText,
              sourceFilter === 'twitter' && styles.filterButtonTextActive,
            ]}
          >
            𝕏
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            sourceFilter === 'tiktok' && styles.filterButtonActive,
          ]}
          onPress={() => handleSourceFilter('tiktok')}
        >
          <Text
            style={[
              styles.filterButtonText,
              sourceFilter === 'tiktok' && styles.filterButtonTextActive,
            ]}
          >
            TikTok
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            sourceFilter === 'instagram' && styles.filterButtonActive,
          ]}
          onPress={() => handleSourceFilter('instagram')}
        >
          <Text
            style={[
              styles.filterButtonText,
              sourceFilter === 'instagram' && styles.filterButtonTextActive,
            ]}
          >
            IG
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            sourceFilter === 'google_trends' && styles.filterButtonActive,
          ]}
          onPress={() => handleSourceFilter('google_trends')}
        >
          <Text
            style={[
              styles.filterButtonText,
              sourceFilter === 'google_trends' && styles.filterButtonTextActive,
            ]}
          >
            🔍
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : filteredTrends.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>No Trends</Text>
          <Text style={styles.emptySubtitle}>
            {sourceFilter === 'all'
              ? 'No trend alerts available'
              : `No trends from ${sourceFilter}`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredTrends}
          renderItem={({ item }) => (
            <View style={styles.trendCard}>
              {/* Header */}
              <View style={styles.trendHeader}>
                <View style={styles.trendTitleSection}>
                  <Text style={styles.trendKeyword}>{item.keyword}</Text>
                  <View style={styles.trendMeta}>
                    <View
                      style={[
                        styles.trendTypeBadge,
                        {
                          backgroundColor:
                            getTrendColor(item.trend_type) + '20',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.trendTypeIcon,
                          {
                            color: getTrendColor(item.trend_type),
                          },
                        ]}
                      >
                        {getTrendIcon(item.trend_type)}
                      </Text>
                      <Text
                        style={[
                          styles.trendTypeText,
                          {
                            color: getTrendColor(item.trend_type),
                          },
                        ]}
                      >
                        {item.trend_type}
                      </Text>
                    </View>
                    <View style={styles.sourceTag}>
                      <Text style={styles.sourceIcon}>
                        {getSourceIcon(item.source)}
                      </Text>
                      <Text style={styles.sourceText}>{item.source}</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Metrics */}
              <View style={styles.trendMetrics}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>Mentions</Text>
                  <Text style={styles.metricValue}>{item.mention_count}</Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>Sentiment</Text>
                  <Text style={[styles.metricValue, {color: getSentimentColor(item.sentiment_score)}]}>
                    {formatSentiment(item.sentiment_score)}
                  </Text>
                </View>
              </View>

              {/* Sentiment Bar */}
              <View style={styles.sentimentSection}>
                <Text style={styles.sentimentLabel}>Sentiment Distribution</Text>
                {renderSentimentBar(item.sentiment_score)}
              </View>
            </View>
          )}
          keyExtractor={(item) => item.id.toString()}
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
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  filterButtonTextActive: {
    color: colors.white,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
  },
  trendCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...theme.shadows.sm.ios,
    elevation: theme.shadows.sm.android.elevation,
  },
  trendHeader: {
    marginBottom: spacing.lg,
  },
  trendTitleSection: {
    gap: spacing.md,
  },
  trendKeyword: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  trendMeta: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  trendTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
  },
  trendTypeIcon: {
    fontSize: fontSize.md,
  },
  trendTypeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'capitalize',
  },
  sourceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderRadius: borderRadius.full,
  },
  sourceIcon: {
    fontSize: fontSize.md,
  },
  sourceText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
    textTransform: 'capitalize',
  },
  trendMetrics: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  metricBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  metricValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  sentimentSection: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.lg,
  },
  sentimentLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.md,
  },
  sentimentBar: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
  },
  sentimentFill: {
    height: '100%',
    borderRadius: borderRadius.sm,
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
