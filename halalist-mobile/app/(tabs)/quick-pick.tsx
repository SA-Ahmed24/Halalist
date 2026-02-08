/**
 * Quick Pick Screen
 * AI-powered restaurant recommendation based on saved preferences or current mood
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
  Platform,
  Animated,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../utils/colors';
import { recommendationService, QuickPickResponse } from '../../services/recommendations';
import { restaurantService } from '../../services/restaurants';
import { preferencesService } from '../../services/preferences';
import { useAuth } from '../../context/AuthContext';
import RestaurantCard from '../../components/RestaurantCard';
import { Restaurant, UserPreferences } from '../../types';
import FoodJourneyAnimation from '../../components/FoodJourneyAnimation';
import CelebrationAnimation from '../../components/CelebrationAnimation';
import AnimatedChip from '../../components/AnimatedChip';

const CUISINE_OPTIONS = [
  'Pakistani', 'Indian', 'Turkish', 'Lebanese', 'Middle Eastern',
  'Mediterranean', 'Afghan', 'Korean', 'Egyptian', 'American',
];

const OCCASION_OPTIONS = [
  { value: 'date_night', label: 'Date Night' },
  { value: 'family', label: 'Family' },
  { value: 'friends', label: 'Friends' },
  { value: 'quick_bite', label: 'Quick Bite' },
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
  const { isAuthenticated } = useAuth();
  
  // Landing page state
  const [showLandingPage, setShowLandingPage] = useState(true);
  
  // Saved preferences (loaded from backend)
  const [savedPreferences, setSavedPreferences] = useState<UserPreferences | null>(null);
  const [loadingPreferences, setLoadingPreferences] = useState(false);
  
  // Current mood preferences (temporary override)
  const [currentMoodCuisines, setCurrentMoodCuisines] = useState<string[]>([]);
  const [currentMoodOccasion, setCurrentMoodOccasion] = useState<string>('');
  const [currentMoodPrice, setCurrentMoodPrice] = useState<number | null>(null);
  const [showCurrentMoodSection, setShowCurrentMoodSection] = useState(false);
  const [showCurrentMoodForm, setShowCurrentMoodForm] = useState(false);
  
  // Results
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<QuickPickResponse | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [journeyComplete, setJourneyComplete] = useState(false);
  
  // Landing page animations
  const landingFadeAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    // Landing page entrance animation
    if (showLandingPage) {
      Animated.parallel([
        Animated.timing(landingFadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(buttonScaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showLandingPage]);

  const handleStartQuickPick = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Hide landing page and start loading
    setShowLandingPage(false);
    setLoadingPreferences(true);
    
    try {
      const prefs = await preferencesService.getPreferences();
      
      if (!prefs) {
        // No preferences found - redirect to onboarding
        router.replace('/(auth)/onboarding');
        return;
      }
      
      setSavedPreferences(prefs);
      
      // After preferences are loaded, fetch recommendations
      await fetchRecommendationsFromSavedPreferences(prefs);
    } catch (error: any) {
      console.error('Error loading preferences:', error);
      Alert.alert('Error', 'Failed to load preferences. Please try again.');
      // Show landing page again on error
      setShowLandingPage(true);
    } finally {
      setLoadingPreferences(false);
    }
  };

  const handleStartCurrentMood = () => {
    // Hide landing page and show current mood form
    setShowLandingPage(false);
    setShowCurrentMoodForm(true);
  };

  const fetchRecommendationsFromSavedPreferences = async (prefs?: UserPreferences) => {
    const preferences = prefs || savedPreferences;
    if (!preferences) return;

    setLoading(true);
    try {
      // Convert saved preferences to QuickPickRequest format
      const request = {
        cuisine_types: preferences.favorite_cuisines?.length > 0 
          ? preferences.favorite_cuisines 
          : undefined,
        occasion: preferences.dining_occasions?.length > 0 
          ? preferences.dining_occasions[0] // Use first occasion if multiple
          : undefined,
        price_range: preferences.price_preference || undefined,
      };

      const response = await recommendationService.quickPick(request);
      setResults(response);
      setShowCurrentMoodSection(true); // Show current mood section after results
      setShowCurrentMoodForm(false); // Hide form after getting results
      
      // Show celebration if high score
      if (response.results.length > 0 && response.results[0].score > 80) {
        setShowCelebration(true);
        setTimeout(() => setShowCelebration(false), 3000);
      }
    } catch (error: any) {
      console.error('Error getting recommendations:', error);
      Alert.alert('Error', 'Failed to get recommendations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendationsWithCurrentMood = async () => {
    // Use current mood preferences if set, otherwise use saved preferences
    const cuisineTypes = currentMoodCuisines.length > 0 
      ? currentMoodCuisines 
      : savedPreferences?.favorite_cuisines || [];
    
    const occasion = currentMoodOccasion 
      ? currentMoodOccasion 
      : savedPreferences?.dining_occasions?.[0] || undefined;
    
    const priceRange = currentMoodPrice !== null 
      ? currentMoodPrice 
      : savedPreferences?.price_preference || undefined;

    if (cuisineTypes.length === 0 && !occasion && !priceRange) {
      Alert.alert('Select Preferences', 'Please select at least one preference to find your perfect spot!');
      return;
    }

    setLoading(true);
    try {
      const response = await recommendationService.quickPick({
        cuisine_types: cuisineTypes.length > 0 ? cuisineTypes : undefined,
        occasion: occasion || undefined,
        price_range: priceRange || undefined,
      });
      setResults(response);
      setShowCurrentMoodForm(false); // Hide form after getting results
      
      // Show celebration if high score
      if (response.results.length > 0 && response.results[0].score > 80) {
        setShowCelebration(true);
        setTimeout(() => setShowCelebration(false), 3000);
      }
    } catch (error: any) {
      console.error('Error getting recommendations:', error);
      Alert.alert('Error', 'Failed to get recommendations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleCuisine = (cuisine: string) => {
    setCurrentMoodCuisines(prev =>
      prev.includes(cuisine)
        ? prev.filter(c => c !== cuisine)
        : [...prev, cuisine]
    );
  };

  const handleApplyCurrentMood = () => {
    fetchRecommendationsWithCurrentMood();
  };

  const handlePickAgain = async () => {
    // Clear results first to show loading state
    setResults(null);
    
    // Use current mood preferences if set, otherwise use saved preferences
    if (currentMoodCuisines.length > 0 || currentMoodOccasion || currentMoodPrice !== null) {
      await fetchRecommendationsWithCurrentMood();
    } else if (savedPreferences) {
      await fetchRecommendationsFromSavedPreferences();
    }
  };

  const handleResetCurrentMood = () => {
    setCurrentMoodCuisines([]);
    setCurrentMoodOccasion('');
    setCurrentMoodPrice(null);
  };

  const handleRestaurantPress = (restaurant: Restaurant) => {
    router.push(`/restaurant/${restaurant.id}`);
  };

  const handleLikePress = async (restaurant: Restaurant) => {
    try {
      await restaurantService.toggleLike(restaurant.id);
      // Update results if they exist
      if (results) {
        const updatedResults = {
          ...results,
          results: results.results.map(item =>
            item.restaurant.id === restaurant.id
              ? {
                  ...item,
                  restaurant: {
                    ...item.restaurant,
                    is_liked: !item.restaurant.is_liked,
                  },
                }
              : item
          ),
        };
        setResults(updatedResults);
      }
    } catch (error: any) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like. Please try again.');
    }
  };

  // Landing page
  if (showLandingPage) {
    return (
      <View style={[styles.container, styles.landingContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Animated.View
          style={[
            styles.landingContent,
            {
              opacity: landingFadeAnim,
            },
          ]}
        >
          <View style={styles.landingHeader}>
            <Text style={styles.landingEmoji}>⚡</Text>
            <Text style={styles.landingTitle}>Quick Pick</Text>
            <Text style={styles.landingSubtitle}>
              Stop scrolling, start eating!{'\n'}Get instant AI-powered recommendations.
            </Text>
          </View>

          {/* Food Journey Animation */}
          <FoodJourneyAnimation onComplete={() => setJourneyComplete(true)} />

          <View style={styles.landingFeatures}>
            <View style={styles.featureItem}>
              <Text style={styles.featureIcon}>✨</Text>
              <Text style={styles.featureText}>Personalized</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureIcon}>👥</Text>
              <Text style={styles.featureText}>Friends' picks</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureIcon}>⚡</Text>
              <Text style={styles.featureText}>Instant</Text>
            </View>
          </View>

          <Animated.View
            style={[
              styles.landingButtons,
              {
                transform: [{ scale: buttonScaleAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.landingButton, (loadingPreferences || loading) && styles.landingButtonDisabled]}
              onPress={handleStartQuickPick}
              disabled={loadingPreferences || loading}
              activeOpacity={0.85}
            >
              {(loadingPreferences || loading) ? (
                <ActivityIndicator color={colors.secondary} />
              ) : (
                <>
                  <Text style={styles.landingButtonText}>🍽️ Find My Perfect Spot</Text>
                  <Text style={styles.landingButtonArrow}>→</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.landingButtonSecondary}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleStartCurrentMood();
              }}
              disabled={loadingPreferences || loading}
              activeOpacity={0.8}
            >
              <Text style={styles.landingButtonSecondaryText}>🎯 Search by Current Mood</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </View>
    );
  }

  // Loading preferences or recommendations
  if (loadingPreferences || loading) {
    return (
      <View style={[styles.container, styles.centerContent, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>
          {loadingPreferences ? 'Loading your preferences...' : 'Finding your perfect spots...'}
        </Text>
      </View>
    );
  }

  // Current mood form view (shown when user selects "Search by Current Mood" from landing or results)
  if (showCurrentMoodForm) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formHeader}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                setShowCurrentMoodForm(false);
                // If we have results, go back to results, otherwise go to landing
                if (results) {
                  // Stay on results page
                } else {
                  setShowLandingPage(true);
                }
              }}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.formTitle}>What's Your Current Mood?</Text>
            <Text style={styles.formSubtitle}>
              Tell us what you're in the mood for right now
            </Text>
          </View>

          {/* Cuisine Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What cuisine?</Text>
            <View style={styles.chipsContainer}>
              {CUISINE_OPTIONS.map(cuisine => (
                <AnimatedChip
                  key={cuisine}
                  label={cuisine}
                  selected={currentMoodCuisines.includes(cuisine)}
                  onPress={() => toggleCuisine(cuisine)}
                />
              ))}
            </View>
          </View>

          {/* Occasion Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What's the vibe?</Text>
            <View style={styles.optionsContainer}>
              {OCCASION_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionButton,
                    currentMoodOccasion === option.value && styles.optionButtonActive,
                  ]}
                  onPress={() => setCurrentMoodOccasion(
                    currentMoodOccasion === option.value ? '' : option.value
                  )}
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      currentMoodOccasion === option.value && styles.optionButtonTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Price Range Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Price range?</Text>
            <View style={styles.priceContainer}>
              {PRICE_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.priceButton,
                    currentMoodPrice === option.value && styles.priceButtonActive,
                  ]}
                  onPress={() => setCurrentMoodPrice(
                    currentMoodPrice === option.value ? null : option.value
                  )}
                >
                  <Text
                    style={[
                      styles.priceButtonText,
                      currentMoodPrice === option.value && styles.priceButtonTextActive,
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
            style={[styles.ctaButton, loading && styles.ctaButtonDisabled]}
            onPress={async () => {
              await fetchRecommendationsWithCurrentMood();
              setShowCurrentMoodForm(false);
            }}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.secondary} />
            ) : (
              <Text style={styles.ctaButtonText}>Find My Spot</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Results view
  if (results && !showCurrentMoodForm) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.resultsContent, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.resultsHeader}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                setResults(null);
                setShowLandingPage(true);
                setCurrentMoodCuisines([]);
                setCurrentMoodOccasion('');
                setCurrentMoodPrice(null);
              }}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
            <View style={styles.resultsHeaderTop}>
              <Text style={styles.resultsTitle}>Your Perfect Spots</Text>
              <TouchableOpacity
                style={styles.currentMoodToggleButton}
                onPress={() => setShowCurrentMoodForm(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.currentMoodToggleButtonText}>
                  🎯 Current Mood
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.resultsSubtitle}>
              Based on your preferences, here are our top picks:
            </Text>
          </View>

          {results.results.map((item, index) => (
            <View key={item.restaurant.id} style={styles.resultCard}>
              <View style={styles.resultBadge}>
                <Text style={styles.resultBadgeText}>#{index + 1} Pick</Text>
                {item.score > 80 && (
                  <Text style={styles.perfectMatchBadge}>✨ Perfect Match!</Text>
                )}
              </View>
              <RestaurantCard
                restaurant={item.restaurant}
                onPress={() => handleRestaurantPress(item.restaurant)}
                onLikePress={() => handleLikePress(item.restaurant)}
              />
              <View style={styles.explanationBox}>
                <Text style={styles.explanationIcon}>💡</Text>
                <Text style={styles.explanationText}>{item.explanation}</Text>
              </View>
            </View>
          ))}
          
          {/* Celebration Animation */}
          <CelebrationAnimation visible={showCelebration} />

          <TouchableOpacity
            style={styles.pickAgainButton}
            onPress={handlePickAgain}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.pickAgainButtonText}>Pick Again</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Initial loading state (fetching recommendations)
  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Finding your perfect spots...</Text>
      </View>
    );
  }

  // This should not be reached, but fallback just in case
  return (
    <View style={[styles.container, styles.centerContent, { paddingTop: insets.top }]}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 16,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 16,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chipTextActive: {
    color: colors.white,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  optionButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
  },
  optionButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  optionButtonTextActive: {
    color: colors.white,
  },
  priceContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  priceButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
  },
  priceButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  priceButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  priceButtonTextActive: {
    color: colors.white,
  },
  ctaButton: {
    backgroundColor: colors.accent,
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  ctaButtonDisabled: {
    opacity: 0.6,
  },
  ctaButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
  },
  // Results styles
  resultsContent: {
    padding: 20,
    paddingTop: 16,
  },
  resultsHeader: {
    marginBottom: 24,
  },
  resultsHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
    gap: 12,
  },
  resultsTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'left',
  },
  currentMoodToggleButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  currentMoodToggleButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  resultsSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  resultCard: {
    marginBottom: 24,
    position: 'relative',
  },
  resultBadge: {
    position: 'absolute',
    top: 8,
    left: 24,
    zIndex: 10,
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  resultBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
  },
  perfectMatchBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondary,
    marginTop: 2,
  },
  explanationBox: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  explanationIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  explanationText: {
    flex: 1,
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  pickAgainButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  pickAgainButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
  },
  // Current Mood Section
  currentMoodSection: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
    marginBottom: 16,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  // Form styles (for current mood form from landing)
  formHeader: {
    marginBottom: 32,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 60,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  formSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  currentMoodHeader: {
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  currentMoodTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  currentMoodSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  currentMoodActions: {
    marginTop: 16,
    gap: 12,
  },
  applyMoodButton: {
    backgroundColor: colors.accent,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  applyMoodButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
  },
  resetMoodButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  resetMoodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  // Landing Page styles
  landingContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  landingContent: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  landingHeader: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 24,
  },
  landingEmoji: {
    fontSize: 60,
    marginBottom: 12,
  },
  landingTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  landingSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  landingFeatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 8,
  },
  featureItem: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: 12,
    borderRadius: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  featureIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  featureText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  landingButton: {
    backgroundColor: colors.accent,
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  landingButtonDisabled: {
    opacity: 0.7,
  },
  landingButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
    marginRight: 8,
  },
  landingButtonArrow: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondary,
  },
  landingButtons: {
    gap: 12,
  },
  landingButtonSecondary: {
    backgroundColor: colors.white,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  landingButtonSecondaryText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
});
