/**
 * Demographics Screen - Visitor demographics and preferences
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { analyticsService } from '../../services/analytics';

const screenWidth = Dimensions.get('window').width;

interface DemographicData {
  cuisine_preferences?: { [key: string]: number };
  price_distribution?: { [key: string]: number };
  visit_frequency?: { [key: string]: number };
}

export default function DemographicsScreen() {
  const router = useRouter();
  const { restaurantId } = useLocalSearchParams<{ restaurantId: string }>();

  const [demographics, setDemographics] = useState<DemographicData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (restaurantId) {
      loadDemographics();
    }
  }, [restaurantId]);

  const loadDemographics = async () => {
    if (!restaurantId) return;

    setLoading(true);
    try {
      const data = await analyticsService.getDemographics(parseInt(restaurantId));
      setDemographics(data);
    } catch (error) {
      console.error('Error loading demographics:', error);
      Alert.alert('Error', 'Failed to load demographics.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadDemographics();
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const calculateTotal = (data: { [key: string]: number }): number => {
    return Object.values(data).reduce((sum, val) => sum + val, 0);
  };

  const getPercentage = (value: number, total: number): number => {
    return total > 0 ? (value / total) * 100 : 0;
  };

  const renderHorizontalBar = (
    label: string,
    value: number,
    percentage: number,
    color: string
  ) => {
    const barWidth = (screenWidth - spacing.lg * 2 - spacing.xl * 2 - 80) * (percentage / 100);

    return (
      <View style={styles.barRow} key={label}>
        <View style={styles.barLabel}>
          <Text style={styles.barLabelText}>{label}</Text>
        </View>
        <View style={styles.barContainer}>
          <View
            style={[
              styles.barFill,
              { width: Math.max(barWidth, 30), backgroundColor: color },
            ]}
          />
        </View>
        <View style={styles.barValue}>
          <Text style={styles.barValueText}>{percentage.toFixed(0)}%</Text>
        </View>
      </View>
    );
  };

  const renderCuisinePreferences = () => {
    if (!demographics?.cuisine_preferences || Object.keys(demographics.cuisine_preferences).length === 0) {
      return null;
    }

    const total = calculateTotal(demographics.cuisine_preferences);
    const sortedCuisines = Object.entries(demographics.cuisine_preferences)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const colors_array = [
      colors.primary,
      colors.secondary,
      colors.accent,
      colors.info,
      colors.success,
      colors.warning,
      colors.error,
      colors.trending,
    ];

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cuisine Preferences</Text>
        <View style={styles.barsContainer}>
          {sortedCuisines.map((item, index) => {
            const [cuisine, count] = item;
            const percentage = getPercentage(count, total);
            return renderHorizontalBar(
              cuisine,
              count,
              percentage,
              colors_array[index % colors_array.length]
            );
          })}
        </View>
      </View>
    );
  };

  const renderPriceDistribution = () => {
    if (!demographics?.price_distribution || Object.keys(demographics.price_distribution).length === 0) {
      return null;
    }

    const total = calculateTotal(demographics.price_distribution);
    const priceOrder = ['$', '$$', '$$$', '$$$$'];
    const sortedPrices = priceOrder
      .filter((price) => demographics?.price_distribution?.[price])
      .map((price) => [price, demographics?.price_distribution?.[price]] as const);

    const price_colors = [
      colors.info,
      colors.primary,
      colors.accent,
      colors.trending,
    ];

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Price Range Distribution</Text>
        <View style={styles.barsContainer}>
          {sortedPrices.map((item, index) => {
            const [price, count] = item;
            const percentage = getPercentage(count ?? 0, total);
            return renderHorizontalBar(
              `${price} (${count ?? 0})`,
              count ?? 0,
              percentage,
              price_colors[index % price_colors.length]
            );
          })}
        </View>
      </View>
    );
  };

  const renderVisitFrequency = () => {
    if (!demographics?.visit_frequency || Object.keys(demographics.visit_frequency).length === 0) {
      return null;
    }

    const total = calculateTotal(demographics.visit_frequency);
    const frequencyOrder = ['First Time', 'Occasional', 'Regular', 'Frequent'];
    const sortedFrequency = frequencyOrder
      .filter((freq) => demographics?.visit_frequency?.[freq])
      .map((freq) => [freq, demographics?.visit_frequency?.[freq]] as const);

    const freq_colors = [
      colors.info,
      colors.accent,
      colors.primary,
      colors.success,
    ];

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Visit Frequency Distribution</Text>
        <View style={styles.barsContainer}>
          {sortedFrequency.map((item, index) => {
            const [frequency, count] = item;
            const percentage = getPercentage(count ?? 0, total);
            return renderHorizontalBar(
              frequency,
              count ?? 0,
              percentage,
              freq_colors[index % freq_colors.length]
            );
          })}
        </View>
      </View>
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

  const hasData =
    (demographics?.cuisine_preferences && Object.keys(demographics.cuisine_preferences).length > 0) ||
    (demographics?.price_distribution && Object.keys(demographics.price_distribution).length > 0) ||
    (demographics?.visit_frequency && Object.keys(demographics.visit_frequency).length > 0);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Demographics</Text>
      </View>

      {!hasData ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>No Data</Text>
          <Text style={styles.emptySubtitle}>Demographics data not available yet</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {renderCuisinePreferences()}
          {renderPriceDistribution()}
          {renderVisitFrequency()}

          {/* Footer spacer */}
          <View style={{ height: spacing.lg }} />
        </ScrollView>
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
  section: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.lg,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    ...theme.shadows.sm.ios,
    elevation: theme.shadows.sm.android.elevation,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  barsContainer: {
    gap: spacing.lg,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  barLabel: {
    width: 80,
  },
  barLabelText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
  },
  barContainer: {
    flex: 1,
    height: 24,
    backgroundColor: colors.background,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  barFill: {
    height: '100%',
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
  },
  barValue: {
    width: 50,
    alignItems: 'flex-end',
  },
  barValueText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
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
});
