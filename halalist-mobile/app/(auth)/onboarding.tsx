/**
 * Onboarding Screen
 * Polished 4-step wizard for preference setup
 *
 * Flow:
 * 1. Cuisines (multi-select chips with emojis)
 * 2. Budget (2x2 grid of cards)
 * 3. Occasions (2x2 grid with emojis)
 * 4. Halal Preferences (4 descriptive cards, optional)
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../utils/colors';
import { spacing, borderRadius, fontSize, fontWeight, animation } from '../../utils/theme';
import { preferencesService } from '../../services/preferences';

const CUISINES = [
  { value: 'Pakistani', emoji: '🇵🇰' },
  { value: 'Indian', emoji: '🇮🇳' },
  { value: 'Turkish', emoji: '🇹🇷' },
  { value: 'Lebanese', emoji: '🇱🇧' },
  { value: 'Afghan', emoji: '🇦🇫' },
  { value: 'Somali', emoji: '🇸🇴' },
  { value: 'Arab', emoji: '🕌' },
  { value: 'Egyptian', emoji: '🇪🇬' },
  { value: 'Malaysian', emoji: '🇲🇾' },
  { value: 'Indonesian', emoji: '🇮🇩' },
  { value: 'Mediterranean', emoji: '🏛️' },
  { value: 'Moroccan', emoji: '🇲🇦' },
];

const OCCASIONS = [
  { value: 'quick_bite', label: 'Quick Bite', emoji: '🍕' },
  { value: 'friends', label: 'Friends Hangout', emoji: '👫' },
  { value: 'family', label: 'Family Dinner', emoji: '👨‍👩‍👧‍👦' },
  { value: 'date_night', label: 'Date Night', emoji: '💑' },
];

const HALAL_TYPES = [
  { value: 'hand_slaughter', emoji: '✋', label: 'Hand Slaughter', description: 'Traditional zabiha method' },
  { value: 'machine_slaughter', emoji: '⚙️', label: 'Machine Slaughter', description: 'Mechanically processed halal' },
  { value: 'halal_certified', emoji: '✅', label: 'Halal Certified', description: 'Third-party certified' },
  { value: 'muslim_owned', emoji: '🕌', label: 'Muslim Owned', description: 'Muslim-owned establishment' },
];

const BUDGETS = [
  { value: 1, label: 'Budget Friendly', symbol: '$', description: 'Under $10 per person' },
  { value: 2, label: 'Moderate', symbol: '$$', description: '$10-20 per person' },
  { value: 3, label: 'Upscale', symbol: '$$$', description: '$20-40 per person' },
  { value: 4, label: 'Fine Dining', symbol: '$$$$', description: '$40+ per person' },
];

const { width } = Dimensions.get('window');

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Preferences state
  const [favoriteCuisines, setFavoriteCuisines] = useState<string[]>([]);
  const [pricePreference, setPricePreference] = useState<number | null>(null);
  const [diningOccasions, setDiningOccasions] = useState<string[]>([]);
  const [preferredHalalTypes, setPreferredHalalTypes] = useState<string[]>([]);

  const totalSteps = 4;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Animate slide when step changes
  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: (step - 1) * -width,
      duration: animation.normal,
      useNativeDriver: true,
    }).start();
  }, [step]);

  const toggleCuisine = (cuisine: string) => {
    setFavoriteCuisines(prev =>
      prev.includes(cuisine)
        ? prev.filter(c => c !== cuisine)
        : [...prev, cuisine]
    );
  };

  const toggleOccasion = (occasion: string) => {
    setDiningOccasions(prev =>
      prev.includes(occasion)
        ? prev.filter(o => o !== occasion)
        : [...prev, occasion]
    );
  };

  const toggleHalalType = (halalType: string) => {
    setPreferredHalalTypes(prev =>
      prev.includes(halalType)
        ? prev.filter(h => h !== halalType)
        : [...prev, halalType]
    );
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      await preferencesService.updatePreferences({
        favorite_cuisines: favoriteCuisines,
        price_preference: pricePreference,
        dining_occasions: diningOccasions,
        preferred_halal_types: preferredHalalTypes,
      });
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error('Error saving preferences:', error);
      Alert.alert('Error', 'Failed to save preferences. You can set them later in your profile.');
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return favoriteCuisines.length > 0;
      case 2:
        return pricePreference !== null;
      case 3:
        return diningOccasions.length > 0;
      case 4:
        return true; // Halal types are optional
      default:
        return false;
    }
  };

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>What cuisines do you love?</Text>
              <Text style={styles.stepSubtitle}>Select at least one to continue</Text>
            </View>
            <View style={styles.cuisineGrid}>
              {CUISINES.map(cuisine => (
                <TouchableOpacity
                  key={cuisine.value}
                  style={[
                    styles.cuisineChip,
                    favoriteCuisines.includes(cuisine.value) && styles.cuisineChipActive,
                  ]}
                  onPress={() => toggleCuisine(cuisine.value)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cuisineEmoji}>{cuisine.emoji}</Text>
                  <Text
                    style={[
                      styles.cuisineLabel,
                      favoriteCuisines.includes(cuisine.value) && styles.cuisineLabelActive,
                    ]}
                  >
                    {cuisine.value}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );

      case 2:
        return (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>What's your budget?</Text>
              <Text style={styles.stepSubtitle}>Choose one budget level</Text>
            </View>
            <View style={styles.budgetGrid}>
              {BUDGETS.map(budget => (
                <TouchableOpacity
                  key={budget.value}
                  style={[
                    styles.budgetCard,
                    pricePreference === budget.value && styles.budgetCardActive,
                  ]}
                  onPress={() => setPricePreference(budget.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.budgetSymbol,
                    pricePreference === budget.value && styles.budgetSymbolActive,
                  ]}>
                    {budget.symbol}
                  </Text>
                  <Text style={[
                    styles.budgetLabel,
                    pricePreference === budget.value && styles.budgetLabelActive,
                  ]}>
                    {budget.label}
                  </Text>
                  <Text style={[
                    styles.budgetDescription,
                    pricePreference === budget.value && styles.budgetDescriptionActive,
                  ]}>
                    {budget.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );

      case 3:
        return (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>What occasions do you dine for?</Text>
              <Text style={styles.stepSubtitle}>Select at least one</Text>
            </View>
            <View style={styles.occasionGrid}>
              {OCCASIONS.map(occasion => (
                <TouchableOpacity
                  key={occasion.value}
                  style={[
                    styles.occasionCard,
                    diningOccasions.includes(occasion.value) && styles.occasionCardActive,
                  ]}
                  onPress={() => toggleOccasion(occasion.value)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.occasionEmoji}>{occasion.emoji}</Text>
                  <Text style={[
                    styles.occasionLabel,
                    diningOccasions.includes(occasion.value) && styles.occasionLabelActive,
                  ]}>
                    {occasion.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );

      case 4:
        return (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Halal preferences</Text>
              <Text style={styles.stepSubtitle}>Optional - select your preferred types</Text>
            </View>
            <View style={styles.halalGrid}>
              {HALAL_TYPES.map(halal => (
                <TouchableOpacity
                  key={halal.value}
                  style={[
                    styles.halalCard,
                    preferredHalalTypes.includes(halal.value) && styles.halalCardActive,
                  ]}
                  onPress={() => toggleHalalType(halal.value)}
                  activeOpacity={0.8}
                >
                  <View style={styles.halalIconContainer}>
                    <Text style={styles.halalEmoji}>{halal.emoji}</Text>
                  </View>
                  <Text style={[
                    styles.halalLabel,
                    preferredHalalTypes.includes(halal.value) && styles.halalLabelActive,
                  ]}>
                    {halal.label}
                  </Text>
                  <Text style={[
                    styles.halalDescription,
                    preferredHalalTypes.includes(halal.value) && styles.halalDescriptionActive,
                  ]}>
                    {halal.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Saving your preferences...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(step / totalSteps) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          Step {step} of {totalSteps}
        </Text>
      </View>

      {/* Scrollable Step Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={true}
      >
        {renderStepContent()}
      </ScrollView>

      {/* Navigation Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        {/* Back Button */}
        {step > 1 && (
          <TouchableOpacity
            style={styles.backButtonContainer}
            onPress={handleBack}
            activeOpacity={0.6}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        )}

        {/* Main Action Buttons */}
        <View style={styles.mainButtonsRow}>
          {step === totalSteps && (
            <TouchableOpacity
              style={styles.skipFinalButton}
              onPress={handleSkip}
              activeOpacity={0.6}
            >
              <Text style={styles.skipFinalButtonText}>Skip</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.continueButton,
              !canProceed() && styles.continueButtonDisabled,
            ]}
            onPress={handleNext}
            disabled={!canProceed()}
            activeOpacity={0.85}
          >
            <Text style={styles.continueButtonText}>
              {step === totalSteps ? 'Complete' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // ===== Container & Layout =====
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.lg,
    fontSize: fontSize.lg,
    color: colors.textSecondary,
    fontWeight: fontWeight.semibold,
  },

  // ===== Progress Bar =====
  progressContainer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: borderRadius.full,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
  progressText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: fontWeight.medium,
  },

  // ===== Scroll View =====
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    paddingBottom: spacing.xxl,
  },

  // ===== Step Container & Header =====
  stepContainer: {
    flex: 1,
  },
  stepHeader: {
    marginBottom: spacing.xxxl,
  },
  stepTitle: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.black,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    lineHeight: 36,
  },
  stepSubtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    fontWeight: fontWeight.regular,
  },

  // ===== Cuisine Chips (3-column grid) =====
  cuisineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
    justifyContent: 'flex-start',
  },
  cuisineChip: {
    width: '31%',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuisineChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  cuisineEmoji: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  cuisineLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cuisineLabelActive: {
    color: colors.white,
  },

  // ===== Budget Cards (2x2 grid) =====
  budgetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  budgetCard: {
    width: '48%',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetCardActive: {
    backgroundColor: '#F0FDF4',
    borderColor: colors.primary,
  },
  budgetSymbol: {
    fontSize: 28,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  budgetSymbolActive: {
    color: colors.primary,
  },
  budgetLabel: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  budgetLabelActive: {
    color: colors.primary,
  },
  budgetDescription: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: fontWeight.regular,
  },
  budgetDescriptionActive: {
    color: colors.primary,
  },

  // ===== Occasion Cards (2x2 grid) =====
  occasionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  occasionCard: {
    width: '48%',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  occasionCardActive: {
    backgroundColor: '#F0FDF4',
    borderColor: colors.primary,
  },
  occasionEmoji: {
    fontSize: 40,
    marginBottom: spacing.md,
  },
  occasionLabel: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  occasionLabelActive: {
    color: colors.primary,
  },

  // ===== Halal Cards (2x2 grid) =====
  halalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  halalCard: {
    width: '48%',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  halalCardActive: {
    backgroundColor: '#F0FDF4',
    borderColor: colors.primary,
  },
  halalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  halalEmoji: {
    fontSize: 24,
  },
  halalLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  halalLabelActive: {
    color: colors.primary,
  },
  halalDescription: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: fontWeight.regular,
  },
  halalDescriptionActive: {
    color: colors.primary,
  },

  // ===== Footer & Buttons =====
  footer: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },

  // Back Button
  backButtonContainer: {
    marginBottom: spacing.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },

  // Main buttons row
  mainButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  // Skip button (final step)
  skipFinalButton: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  skipFinalButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },

  // Continue button
  continueButton: {
    flex: 1,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: '#D1D5DB',
    opacity: 0.6,
  },
  continueButtonText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
});

