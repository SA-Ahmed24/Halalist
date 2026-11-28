/**
 * Quick Pick Screen - Redesigned
 * AI-powered restaurant recommendations with a fun, polished landing page → results experience
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Animated,
  Switch,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../utils/colors';
import { theme } from '../../utils/theme';
import { recommendationService, QuickPickResponse, GroupPickResponse } from '../../services/recommendations';
import { preferencesService } from '../../services/preferences';
import { groupsService } from '../../services/groups';
import { UserPreferences, Group } from '../../types';

const OCCASION_EMOJIS: { [key: string]: string } = {
  'quick_bite': '🍕',
  'friends': '👫',
  'family': '👨‍👩‍👧‍👦',
  'date_night': '💑',
};

const OCCASION_OPTIONS = [
  { value: 'quick_bite', label: 'Quick Bite', emoji: '🍕' },
  { value: 'friends', label: 'Friends Hangout', emoji: '👫' },
  { value: 'family', label: 'Family Dinner', emoji: '👨‍👩‍👧‍👦' },
  { value: 'date_night', label: 'Date Night', emoji: '💑' },
];

const CUISINE_OPTIONS = [
  'Pakistani', 'Indian', 'Turkish', 'Lebanese', 'Mediterranean',
  'Afghan', 'Korean', 'Egyptian', 'American', 'Chinese',
];

const PRICE_OPTIONS = [
  { value: 1, label: '$' },
  { value: 2, label: '$$' },
  { value: 3, label: '$$$' },
  { value: 4, label: '$$$$' },
];

export default function QuickPickScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Screen state
  const [showLandingPage, setShowLandingPage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<QuickPickResponse | GroupPickResponse | null>(null);

  // Landing page preferences
  const [selectedOccasion, setSelectedOccasion] = useState<string>('');
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);

  // Group quick pick state
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [loadingGroups, setLoadingGroups] = useState(false);

  // Animations
  const landingFadeAnim = useRef(new Animated.Value(1)).current;
  const resultsTranslateAnim = useRef(new Animated.Value(50)).current;
  const resultsFadeAnim = useRef(new Animated.Value(0)).current;

  // Load user's groups when component mounts
  useEffect(() => {
    const loadGroups = async () => {
      try {
        setLoadingGroups(true);
        const userGroups = await groupsService.getGroups();
        setGroups(userGroups);
      } catch (error) {
        console.error('Error loading groups:', error);
      } finally {
        setLoadingGroups(false);
      }
    };

    loadGroups();
  }, []);

  // Handle transition from landing → results
  useEffect(() => {
    if (!showLandingPage && results) {
      // Fade out landing, fade in + slide up results
      Animated.parallel([
        Animated.timing(landingFadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(resultsFadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(resultsTranslateAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (showLandingPage) {
      // Reset animations when going back to landing
      Animated.parallel([
        Animated.timing(landingFadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(resultsFadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(resultsTranslateAnim, {
          toValue: 50,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showLandingPage, results]);

  // Fetch recommendations based on selected preferences
  const handleFindSpot = async () => {
    if (!selectedOccasion) {
      Alert.alert('Missing Selection', 'Please select an occasion to find your perfect spot!');
      return;
    }

    if (isGroupMode && !selectedGroup) {
      Alert.alert('Missing Selection', 'Please select a group for group quick pick!');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);

    try {
      const params = {
        cuisine_types: selectedCuisines.length > 0 ? selectedCuisines : undefined,
        occasion: selectedOccasion || undefined,
        price_range: selectedPrice || undefined,
      };

      let response;
      if (isGroupMode && selectedGroup) {
        // Get group pick recommendations
        response = await recommendationService.getGroupPick({
          ...params,
          group_id: selectedGroup,
        });
      } else {
        // Get individual quick pick recommendations
        response = await recommendationService.quickPick(params);
      }

      setResults(response);
      setShowLandingPage(false);
    } catch (error: any) {
      console.error('Error getting recommendations:', error);
      Alert.alert('Error', 'Failed to find recommendations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Go back to landing page
  const handlePickAgain = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowLandingPage(true);
    setResults(null);
  };

  // Navigate to restaurant details
  const handleRestaurantPress = (restaurantId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/restaurant/${restaurantId}`);
  };

  // LANDING PAGE
  if (showLandingPage) {
    return (
      <Animated.View
        style={[
          styles.container,
          { opacity: landingFadeAnim, paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
        pointerEvents={showLandingPage ? 'auto' : 'none'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.landingContent, { paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Group Toggle Section (if user has groups) */}
          {groups.length > 0 && (
            <View style={styles.groupToggleSection}>
              <View style={styles.groupToggleContainer}>
                <View>
                  <Text style={styles.groupToggleLabel}>Group Quick Pick</Text>
                  <Text style={styles.groupToggleDescription}>
                    {isGroupMode ? 'Finding spots for your group' : 'Just for you'}
                  </Text>
                </View>
                <Switch
                  value={isGroupMode}
                  onValueChange={(value) => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setIsGroupMode(value);
                    if (!value) {
                      setSelectedGroup(null);
                    }
                  }}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={isGroupMode ? colors.primary : colors.white}
                />
              </View>

              {/* Group Selector Dropdown */}
              {isGroupMode && (
                <View style={styles.groupSelectorContainer}>
                  <Text style={styles.groupSelectorLabel}>Select a group:</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.groupSelectorScroll}
                  >
                    {groups.map(group => (
                      <TouchableOpacity
                        key={group.id}
                        style={[
                          styles.groupButton,
                          selectedGroup === group.id && styles.groupButtonSelected,
                        ]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setSelectedGroup(group.id);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.groupButtonText,
                            selectedGroup === group.id && styles.groupButtonTextSelected,
                          ]}
                        >
                          {group.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          )}

          {/* Header Section */}
          <View style={styles.landingHeader}>
            <Text style={styles.landingEmoji}>⚡</Text>
            <Text style={styles.landingTitle}>Quick Pick</Text>
            <Text style={styles.landingSubtitle}>
              Tell us what you're in the mood for and we'll find the perfect spot
            </Text>
          </View>

          {/* Occasion Section */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>What's the occasion?</Text>
            <View style={styles.occasionGrid}>
              {OCCASION_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.occasionCard,
                    selectedOccasion === option.value && styles.occasionCardSelected,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedOccasion(option.value);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.occasionEmoji}>{option.emoji}</Text>
                  <Text
                    style={[
                      styles.occasionLabel,
                      selectedOccasion === option.value && styles.occasionLabelSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Cuisine Section */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Any cuisine preference?</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cuisineScroll}
            >
              {CUISINE_OPTIONS.map(cuisine => (
                <TouchableOpacity
                  key={cuisine}
                  style={[
                    styles.cuisineChip,
                    selectedCuisines.includes(cuisine) && styles.cuisineChipSelected,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedCuisines(prev =>
                      prev.includes(cuisine)
                        ? prev.filter(c => c !== cuisine)
                        : [...prev, cuisine]
                    );
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.cuisineChipText,
                      selectedCuisines.includes(cuisine) && styles.cuisineChipTextSelected,
                    ]}
                  >
                    {cuisine}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Price Range Section */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Budget?</Text>
            <View style={styles.priceGrid}>
              {PRICE_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.priceChip,
                    selectedPrice === option.value && styles.priceChipSelected,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedPrice(selectedPrice === option.value ? null : option.value);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.priceChipText,
                      selectedPrice === option.value && styles.priceChipTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* CTA Button */}
          <TouchableOpacity
            style={[styles.ctaButton, !selectedOccasion && styles.ctaButtonDisabled]}
            onPress={handleFindSpot}
            disabled={!selectedOccasion || loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Text style={styles.ctaButtonText}>Find My Spot</Text>
                <Text style={styles.ctaButtonEmoji}>⚡</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    );
  }

  // RESULTS PAGE
  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: resultsFadeAnim,
          transform: [{ translateY: resultsTranslateAnim }],
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
      pointerEvents={!showLandingPage ? 'auto' : 'none'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.resultsContent, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={handlePickAgain}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>

        {/* Results Header */}
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>Your Top Picks</Text>
          <Text style={styles.resultsSubtitle}>🎯 Based on your preferences</Text>
        </View>

        {/* Results Cards */}
        {results ? (
          results.results.slice(0, 3).map((item, index) => {
            const matchPercentage = Math.round(item.score * 100);
            const groupConsensus = 'group_consensus' in item ? item.group_consensus : undefined;
            const isTrending = 'is_trending' in item ? item.is_trending : false;

            return (
              <TouchableOpacity
                key={item.restaurant.id}
                style={styles.resultCard}
                onPress={() => handleRestaurantPress(String(item.restaurant.id))}
                activeOpacity={0.85}
              >
                {/* Rank Badge */}
                <View style={styles.rankBadge}>
                  <Text style={styles.rankBadgeText}>#{index + 1}</Text>
                </View>

                {/* Trending Badge */}
                {isTrending && (
                  <View style={styles.trendingBadge}>
                    <Text style={styles.trendingBadgeText}>🔥 Trending</Text>
                  </View>
                )}

                {/* Card Content */}
                <View style={styles.resultCardContent}>
                  {/* Restaurant Name & Cuisine */}
                  <Text style={styles.restaurantName}>{item.restaurant.name}</Text>
                  <Text style={styles.restaurantCuisine}>
                    {item.restaurant.cuisine_types?.join(', ') || 'Mixed Cuisine'}
                  </Text>

                  {/* Badges Row */}
                  <View style={styles.badgesRow}>
                    {item.restaurant.halal_type && (
                      <View style={styles.halalBadge}>
                        <Text style={styles.halalBadgeText}>
                          {item.restaurant.halal_type === 'hand_slaughter'
                            ? '✓ Halal'
                            : '✓ Certified'}
                        </Text>
                      </View>
                    )}
                    {item.restaurant.average_rating && (
                      <View style={styles.ratingBadge}>
                        <Text style={styles.ratingBadgeText}>
                          ⭐ {item.restaurant.average_rating}
                        </Text>
                      </View>
                    )}
                    {item.restaurant.price_range && (
                      <View style={styles.priceBadge}>
                        <Text style={styles.priceBadgeText}>
                          {'$'.repeat(item.restaurant.price_range)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Group Consensus Indicator */}
                  {groupConsensus && (
                    <View style={styles.groupConsensusContainer}>
                      <Text style={styles.groupConsensusText}>
                        👥 {groupConsensus.members_who_liked}/{groupConsensus.total_members} members love this
                      </Text>
                    </View>
                  )}

                  {/* Match Score */}
                  <View style={styles.matchScoreContainer}>
                    <Text style={styles.matchScore}>{matchPercentage}% Match</Text>
                  </View>

                  {/* AI Explanation */}
                  <Text style={styles.explanation}>{item.explanation}</Text>

                  {/* View Details Link */}
                  <View style={styles.viewDetailsContainer}>
                    <Text style={styles.viewDetailsText}>View Details</Text>
                    <Text style={styles.viewDetailsArrow}>→</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Finding your perfect spots...</Text>
          </View>
        )}

        {/* Pick Again Button */}
        <TouchableOpacity
          style={styles.pickAgainButton}
          onPress={handlePickAgain}
          activeOpacity={0.85}
        >
          <Text style={styles.pickAgainButtonText}>Pick Again</Text>
        </TouchableOpacity>
      </ScrollView>
    </Animated.View>
  );

}

const styles = StyleSheet.create({
  // Container & Layout
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },

  // ========== LANDING PAGE ==========
  landingContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },

  // Group Toggle Section
  groupToggleSection: {
    marginBottom: theme.spacing.xxxl,
    backgroundColor: colors.groupLight,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
  },

  groupToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  groupToggleLabel: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },

  groupToggleDescription: {
    fontSize: theme.fontSize.sm,
    color: colors.textSecondary,
  },

  groupSelectorContainer: {
    marginTop: theme.spacing.lg,
  },

  groupSelectorLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: theme.spacing.md,
  },

  groupSelectorScroll: {
    paddingHorizontal: theme.spacing.sm,
    gap: theme.spacing.md,
  },

  groupButton: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.full,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    marginHorizontal: theme.spacing.sm,
  },

  groupButtonSelected: {
    backgroundColor: colors.group,
    borderColor: colors.group,
  },

  groupButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textPrimary,
  },

  groupButtonTextSelected: {
    color: colors.white,
  },

  // Landing Header
  landingHeader: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxxl,
  },

  landingEmoji: {
    fontSize: 64,
    marginBottom: theme.spacing.lg,
  },

  landingTitle: {
    fontSize: 28,
    fontWeight: theme.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },

  landingSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: theme.spacing.lg,
  },

  // Common Section Styling
  section: {
    marginBottom: theme.spacing.xxxl,
  },

  sectionLabel: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: theme.spacing.lg,
  },

  // Occasion Cards (2x2 Grid)
  occasionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.lg,
  },

  occasionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: theme.borderRadius.md,
    elevation: 2,
  },

  occasionCardSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },

  occasionEmoji: {
    fontSize: 36,
    marginBottom: theme.spacing.md,
  },

  occasionLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textPrimary,
    textAlign: 'center',
  },

  occasionLabelSelected: {
    color: colors.primary,
    fontWeight: theme.fontWeight.bold,
  },

  // Cuisine Chips (Horizontal Scroll)
  cuisineScroll: {
    paddingHorizontal: theme.spacing.sm,
    gap: theme.spacing.md,
  },

  cuisineChip: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: theme.spacing.sm,
  },

  cuisineChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  cuisineChipText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textPrimary,
  },

  cuisineChipTextSelected: {
    color: colors.white,
  },

  // Price Range Chips
  priceGrid: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },

  priceChip: {
    flex: 1,
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  priceChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  priceChipText: {
    fontSize: 18,
    fontWeight: theme.fontWeight.bold,
    color: colors.textPrimary,
  },

  priceChipTextSelected: {
    color: colors.white,
  },

  // CTA Button
  ctaButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.xxxl,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },

  ctaButtonDisabled: {
    opacity: 0.5,
  },

  ctaButtonText: {
    fontSize: 16,
    fontWeight: theme.fontWeight.bold,
    color: colors.white,
  },

  ctaButtonEmoji: {
    fontSize: 18,
  },

  // ========== RESULTS PAGE ==========
  resultsContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },

  backButton: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },

  backButtonText: {
    fontSize: 16,
    fontWeight: theme.fontWeight.semibold,
    color: colors.primary,
  },

  // Results Header
  resultsHeader: {
    marginBottom: theme.spacing.xxxl,
  },

  resultsTitle: {
    fontSize: 24,
    fontWeight: theme.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },

  resultsSubtitle: {
    fontSize: theme.fontSize.md,
    color: colors.textSecondary,
  },

  // Result Cards
  resultCard: {
    backgroundColor: colors.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },

  rankBadge: {
    position: 'absolute',
    top: theme.spacing.lg,
    left: theme.spacing.lg,
    backgroundColor: colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },

  rankBadgeText: {
    fontSize: 14,
    fontWeight: theme.fontWeight.bold,
    color: colors.white,
  },

  trendingBadge: {
    position: 'absolute',
    top: theme.spacing.lg,
    right: theme.spacing.lg,
    backgroundColor: colors.trending,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
    shadowColor: colors.trending,
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },

  trendingBadgeText: {
    fontSize: 12,
    fontWeight: theme.fontWeight.bold,
    color: colors.white,
  },

  resultCardContent: {
    marginTop: theme.spacing.lg,
  },

  restaurantName: {
    fontSize: 18,
    fontWeight: theme.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },

  restaurantCuisine: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: theme.spacing.md,
  },

  // Badges Row
  badgesRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    flexWrap: 'wrap',
  },

  halalBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
  },

  halalBadgeText: {
    fontSize: 12,
    fontWeight: theme.fontWeight.semibold,
    color: colors.primary,
  },

  ratingBadge: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
  },

  ratingBadgeText: {
    fontSize: 12,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textPrimary,
  },

  priceBadge: {
    backgroundColor: colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
  },

  priceBadgeText: {
    fontSize: 12,
    fontWeight: theme.fontWeight.semibold,
    color: colors.textSecondary,
  },

  // Group Consensus
  groupConsensusContainer: {
    backgroundColor: colors.groupLight,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
  },

  groupConsensusText: {
    fontSize: 13,
    fontWeight: theme.fontWeight.semibold,
    color: colors.group,
  },

  // Match Score
  matchScoreContainer: {
    marginBottom: theme.spacing.md,
  },

  matchScore: {
    fontSize: 14,
    fontWeight: theme.fontWeight.bold,
    color: colors.primary,
  },

  // Explanation
  explanation: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: theme.spacing.lg,
  },

  // View Details
  viewDetailsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },

  viewDetailsText: {
    fontSize: 14,
    fontWeight: theme.fontWeight.semibold,
    color: colors.primary,
  },

  viewDetailsArrow: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: theme.fontWeight.bold,
  },

  // Loading State
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxxl,
  },

  loadingText: {
    marginTop: theme.spacing.lg,
    fontSize: 16,
    color: colors.textSecondary,
  },

  // Pick Again Button
  pickAgainButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.xxxl,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },

  pickAgainButtonText: {
    fontSize: 16,
    fontWeight: theme.fontWeight.bold,
    color: colors.white,
  },
});
