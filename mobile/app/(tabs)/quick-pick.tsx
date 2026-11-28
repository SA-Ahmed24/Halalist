import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { MoodType, BudgetType } from '../../types/quickpick';
import { QuickPickResult } from '../../types/quickpick';
import { getSoloQuickPick } from '../../services/quickpick';
import MoodCard from '../../components/quickpick/MoodCard';
import QuickPickCard from '../../components/quickpick/QuickPickCard';
import {
  FlameIcon,
  CouchIcon,
  PartyIcon,
  BoltIcon,
  HeartPulseIcon,
  FamilyIcon,
  MapPinIcon,
  CheckCircleIcon,
  StarIcon,
} from '../../components/ui/Icons';

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = width - Spacing.lg * 2;

type ScreenState = 'selection' | 'loading' | 'results';

const MOODS = [
  { id: 'adventurous' as MoodType, icon: FlameIcon, label: 'Adventurous' },
  { id: 'comfort' as MoodType, icon: CouchIcon, label: 'Comfort Food' },
  { id: 'celebration' as MoodType, icon: PartyIcon, label: 'Celebration' },
  { id: 'quick' as MoodType, icon: BoltIcon, label: 'Quick Bite' },
  { id: 'date' as MoodType, icon: HeartPulseIcon, label: 'Date Night' },
  { id: 'family' as MoodType, icon: FamilyIcon, label: 'Family' },
];

const BUDGETS = [
  { id: '$' as BudgetType, label: 'Budget' },
  { id: '$$' as BudgetType, label: 'Moderate' },
  { id: '$$$' as BudgetType, label: 'Upscale' },
  { id: '$$$$' as BudgetType, label: 'Fine Dining' },
];

const CUISINES = [
  'Middle Eastern',
  'South Asian',
  'Turkish',
  'Mediterranean',
  'Lebanese',
  'Pakistani',
  'Persian',
];

export default function QuickPickScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [screenState, setScreenState] = useState<ScreenState>('selection');
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<BudgetType | null>(null);
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [results, setResults] = useState<QuickPickResult[]>([]);
  const [currentResultIndex, setCurrentResultIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  // Animation refs
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const orbScale = useRef(new Animated.Value(1)).current;

  // Pulsing animation for loading state
  useEffect(() => {
    if (screenState === 'loading') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Ring pulse animation for orb
      Animated.loop(
        Animated.sequence([
          Animated.timing(orbScale, {
            toValue: 1.2,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(orbScale, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [screenState]);

  const toggleCuisine = (cuisine: string) => {
    setSelectedCuisines((prev) =>
      prev.includes(cuisine)
        ? prev.filter((c) => c !== cuisine)
        : [...prev, cuisine]
    );
  };

  const handleFindSpot = async () => {
    try {
      setScreenState('loading');
      setLoading(true);

      // Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Required',
          'We need your location to find restaurants near you.',
          [{ text: 'OK' }]
        );
        setScreenState('selection');
        setLoading(false);
        return;
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Ensure minimum loading animation time for dramatic effect
      await new Promise((resolve) => setTimeout(resolve, 2500));

      // Fetch quick pick results
      const response = await getSoloQuickPick({
        latitude,
        longitude,
        mood: selectedMood || undefined,
        budget: selectedBudget || undefined,
        cuisine_preference: selectedCuisines.length > 0 ? selectedCuisines.join(',') : undefined,
      });

      if (response && response.length > 0) {
        setResults(response);
        setCurrentResultIndex(0);
        setScreenState('results');
      } else {
        Alert.alert(
          'No Results',
          'No restaurants found matching your preferences.',
          [{ text: 'Try Again', onPress: () => setScreenState('selection') }]
        );
      }
    } catch (error) {
      console.error('Error getting quick pick:', error);
      Alert.alert(
        'Error',
        'Failed to find restaurants. Please try again.',
        [{ text: 'OK', onPress: () => setScreenState('selection') }]
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLetGo = (result: QuickPickResult) => {
    router.push({
      pathname: '/restaurant/[id]',
      params: { id: result.restaurant.id },
    });
  };

  const handleNextPick = () => {
    if (currentResultIndex < results.length - 1) {
      setCurrentResultIndex(currentResultIndex + 1);
    } else {
      setScreenState('selection');
      setSelectedMood(null);
      setSelectedBudget(null);
      setSelectedCuisines([]);
      setCurrentResultIndex(0);
    }
  };

  const handlePickAgain = () => {
    setScreenState('selection');
    setSelectedMood(null);
    setSelectedBudget(null);
    setSelectedCuisines([]);
    setCurrentResultIndex(0);
  };

  if (screenState === 'loading') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          {/* Animated Orb */}
          <Animated.View
            style={[
              styles.pulseOrb,
              {
                backgroundColor: colors.primary,
                transform: [{ scale: orbScale }],
              },
            ]}
          >
            {/* Inner gradient circle */}
            <LinearGradient
              colors={[colors.gradient1, colors.gradient2]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.orbGradient}
            />
          </Animated.View>

          {/* Pulsing message */}
          <Animated.View
            style={[
              styles.messagePulse,
              {
                opacity: pulseAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.6, 1],
                }),
              },
            ]}
          >
            <Text style={[styles.loadingTitle, { color: colors.text }]}>
              Finding Your Perfect Spot
            </Text>
            <Text style={[styles.loadingMessage, { color: colors.textSecondary }]}>
              Scanning restaurants near you...
            </Text>
          </Animated.View>

          {/* Loading Steps with Icons */}
          <View style={styles.stepContainer}>
            <View style={styles.stepItem}>
              <MapPinIcon size={20} color={colors.primary} />
              <Text style={[styles.step, { color: colors.textSecondary }]}>
                Checking what's nearby
              </Text>
            </View>
            <View style={styles.stepItem}>
              <CheckCircleIcon size={20} color={colors.success} />
              <Text style={[styles.step, { color: colors.textSecondary }]}>
                Verifying halal certification
              </Text>
            </View>
            <View style={styles.stepItem}>
              <StarIcon size={20} color={colors.accent} />
              <Text style={[styles.step, { color: colors.textSecondary }]}>
                Finding something amazing
              </Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (screenState === 'results') {
    const currentResult = results[currentResultIndex];
    const hasMoreResults = currentResultIndex < results.length - 1;

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.resultsContent,
            { paddingBottom: 80 + Spacing.xl },
          ]}
        >
          {/* Header */}
          <View style={styles.resultsHeader}>
            <Text style={[styles.resultsTitle, { color: colors.text }]}>
              Your Perfect Pick
            </Text>
            <Text style={[styles.resultsMeta, { color: colors.textSecondary }]}>
              {currentResultIndex + 1} of {results.length}
            </Text>
          </View>

          {/* Primary Result Card */}
          <View style={styles.primaryCardContainer}>
            <QuickPickCard
              result={currentResult}
              onLetGo={() => handleLetGo(currentResult)}
              onNextPick={handleNextPick}
            />
          </View>

          {/* Secondary Results Preview */}
          {results.length > 1 && (
            <View style={styles.secondaryCardsContainer}>
              <Text style={[styles.secondaryTitle, { color: colors.text }]}>
                Other Options
              </Text>
              {results.slice(currentResultIndex + 1, currentResultIndex + 3).map((result, idx) => (
                <QuickPickCard
                  key={result.restaurant.id}
                  result={result}
                  isSmall
                  onLetGo={() => handleLetGo(result)}
                  onNextPick={handleNextPick}
                />
              ))}
            </View>
          )}

          {/* Pick Again Button with Gradient */}
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pickAgainGradient}
          >
            <TouchableOpacity
              style={styles.pickAgainButton}
              onPress={handlePickAgain}
              activeOpacity={0.8}
            >
              <Text style={[styles.pickAgainText, { color: colors.textInverse }]}>
                Pick Again
              </Text>
            </TouchableOpacity>
          </LinearGradient>

          <View style={{ height: Spacing.lg }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Selection state
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 80 + Spacing.xl },
        ]}
      >
        {/* Header with Gradient */}
        <LinearGradient
          colors={[colors.primary, colors.primaryLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textInverse }]}>Quick Pick</Text>
            <Text style={[styles.subtitle, { color: colors.textInverse }]}>
              Let me find your perfect spot
            </Text>
          </View>
        </LinearGradient>

        {/* Mood Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            How are you feeling?
          </Text>
          <View style={styles.moodGrid}>
            {MOODS.slice(0, 2).map((mood) => {
              const IconComponent = mood.icon;
              const isSelected = selectedMood === mood.id;
              return (
                <TouchableOpacity
                  key={mood.id}
                  style={[
                    styles.moodCard,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.surfaceBorder,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setSelectedMood(mood.id)}
                  activeOpacity={0.7}
                >
                  <IconComponent
                    size={36}
                    color={isSelected ? colors.textInverse : colors.primary}
                  />
                  <Text
                    style={[
                      styles.moodLabel,
                      {
                        color: isSelected ? colors.textInverse : colors.text,
                        marginTop: Spacing.sm,
                      },
                    ]}
                  >
                    {mood.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.moodGrid}>
            {MOODS.slice(2, 4).map((mood) => {
              const IconComponent = mood.icon;
              const isSelected = selectedMood === mood.id;
              return (
                <TouchableOpacity
                  key={mood.id}
                  style={[
                    styles.moodCard,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.surfaceBorder,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setSelectedMood(mood.id)}
                  activeOpacity={0.7}
                >
                  <IconComponent
                    size={36}
                    color={isSelected ? colors.textInverse : colors.primary}
                  />
                  <Text
                    style={[
                      styles.moodLabel,
                      {
                        color: isSelected ? colors.textInverse : colors.text,
                        marginTop: Spacing.sm,
                      },
                    ]}
                  >
                    {mood.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.moodGrid}>
            {MOODS.slice(4, 6).map((mood) => {
              const IconComponent = mood.icon;
              const isSelected = selectedMood === mood.id;
              return (
                <TouchableOpacity
                  key={mood.id}
                  style={[
                    styles.moodCard,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.surfaceBorder,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setSelectedMood(mood.id)}
                  activeOpacity={0.7}
                >
                  <IconComponent
                    size={36}
                    color={isSelected ? colors.textInverse : colors.primary}
                  />
                  <Text
                    style={[
                      styles.moodLabel,
                      {
                        color: isSelected ? colors.textInverse : colors.text,
                        marginTop: Spacing.sm,
                      },
                    ]}
                  >
                    {mood.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Cuisine Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Cuisine (Optional)
          </Text>
          <View style={styles.chipsContainer}>
            {CUISINES.map((cuisine) => (
              <TouchableOpacity
                key={cuisine}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selectedCuisines.includes(cuisine)
                      ? colors.primary
                      : colors.surface,
                    borderColor: selectedCuisines.includes(cuisine)
                      ? colors.primary
                      : colors.border,
                    borderWidth: 1,
                  },
                ]}
                onPress={() => toggleCuisine(cuisine)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: selectedCuisines.includes(cuisine)
                        ? colors.textInverse
                        : colors.text,
                    },
                  ]}
                >
                  {cuisine}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Budget Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Budget</Text>
          <View style={styles.budgetGrid}>
            {BUDGETS.map((budget) => (
              <TouchableOpacity
                key={budget.id}
                style={[
                  styles.budgetCard,
                  {
                    backgroundColor: selectedBudget === budget.id
                      ? colors.primary
                      : colors.surface,
                    borderColor: selectedBudget === budget.id
                      ? colors.primary
                      : colors.border,
                    borderWidth: 1.5,
                  },
                  selectedBudget === budget.id && Shadows.md,
                ]}
                onPress={() => setSelectedBudget(budget.id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.budgetText,
                    {
                      color: selectedBudget === budget.id
                        ? colors.textInverse
                        : colors.text,
                    },
                  ]}
                >
                  {budget.id}
                </Text>
                <Text
                  style={[
                    styles.budgetLabel,
                    {
                      color: selectedBudget === budget.id
                        ? colors.textInverse
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {budget.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Call to Action Button with Gradient */}
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.findButtonGradient}
        >
          <TouchableOpacity
            style={styles.findButton}
            onPress={handleFindSpot}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.textInverse} />
            ) : (
              <Text style={[styles.findButtonText, { color: colors.textInverse }]}>
                Find My Spot
              </Text>
            )}
          </TouchableOpacity>
        </LinearGradient>

        <View style={{ height: Spacing.lg }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 0,
  },
  resultsContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },

  // Header
  headerGradient: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
    marginBottom: Spacing.lg,
  },
  header: {
    alignItems: 'center',
  },
  title: {
    fontSize: 36,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: Fonts.dmSans.regular,
    textAlign: 'center',
  },

  // Sections
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.md,
    textTransform: 'capitalize',
  },

  // Mood Grid
  moodGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  moodCard: {
    flex: 1,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodLabel: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.semiBold,
    textAlign: 'center',
  },

  // Cuisine Chips
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
  },

  chipText: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.medium,
  },

  // Budget Grid
  budgetGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  budgetCard: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },

  budgetText: {
    fontSize: 18,
    fontFamily: Fonts.outfit.bold,
  },

  budgetLabel: {
    fontSize: 11,
    fontFamily: Fonts.dmSans.medium,
    marginTop: Spacing.xs,
  },

  // Find Button
  findButtonGradient: {
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.xl,
    overflow: 'hidden',
  },
  findButton: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  findButtonText: {
    fontSize: 16,
    fontFamily: Fonts.outfit.bold,
  },

  // Loading State
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  pulseOrb: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  orbGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 70,
  },
  messagePulse: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  loadingTitle: {
    fontSize: 20,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.sm,
  },
  loadingMessage: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },
  stepContainer: {
    width: '100%',
    gap: Spacing.md,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  step: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    flex: 1,
  },

  // Results
  resultsHeader: {
    marginBottom: Spacing.xl,
  },
  resultsTitle: {
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.xs,
  },
  resultsMeta: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.medium,
  },
  primaryCardContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  secondaryCardsContainer: {
    marginBottom: Spacing.xl,
  },
  secondaryTitle: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pickAgainGradient: {
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.xl,
    overflow: 'hidden',
  },
  pickAgainButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickAgainText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
});
