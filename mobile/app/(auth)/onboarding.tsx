import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import ProgressDots from '../../components/ui/ProgressDots';
import { Spacing, Fonts, BorderRadius } from '../../constants/theme';

interface OnboardingState {
  cuisinePreferences: string[];
  occasionPreferences: string[];
  dietaryRestrictions: string[];
  budgetRange: string;
}

const CUISINES = [
  'Middle Eastern',
  'South Asian',
  'Turkish',
  'Mediterranean',
  'East Asian',
  'African',
  'Mexican',
  'American',
  'Italian',
  'Thai',
];

const OCCASIONS = ['Casual hangout', 'Date night', 'Family dinner', 'Late night', 'Business lunch'];

const DIETARY = [
  'Halal hand slaughter only',
  'No pork derivatives',
  'Nut-free',
  'Gluten-free',
  'Dairy-free',
  'Vegan options',
];

const BUDGET_OPTIONS = [
  { label: '$', value: '1' },
  { label: '$$', value: '2' },
  { label: '$$$', value: '3' },
  { label: '$$$$', value: '4' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { submitUserOnboarding, isLoading } = useAuth();
  const { colors, isDark } = useTheme();

  const [step, setStep] = useState(0);
  const [state, setState] = useState<OnboardingState>({
    cuisinePreferences: [],
    occasionPreferences: [],
    dietaryRestrictions: [],
    budgetRange: '',
  });

  const handleNext = async () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      // Submit onboarding
      try {
        await submitUserOnboarding(state);
        router.replace('/(tabs)');
      } catch (error) {
        Alert.alert(
          'Onboarding Error',
          error instanceof Error ? error.message : 'Failed to save preferences'
        );
      }
    }
  };

  const handleSkip = () => {
    Alert.alert('Skip Onboarding?', 'You can update your preferences later in settings.', [
      { text: 'Cancel', onPress: () => {} },
      {
        text: 'Skip',
        onPress: () => router.replace('/(tabs)'),
      },
    ]);
  };

  const toggleArrayItem = (array: string[], item: string) => {
    if (array.includes(item)) {
      return array.filter((i) => i !== item);
    } else {
      return [...array, item];
    }
  };

  const renderCuisineStep = () => (
    <View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>What are you craving?</Text>
      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>Select your favorite cuisine types</Text>

      <View style={styles.chipsContainer}>
        {CUISINES.map((cuisine) => (
          <Chip
            key={cuisine}
            label={cuisine}
            selected={state.cuisinePreferences.includes(cuisine)}
            onPress={() =>
              setState({
                ...state,
                cuisinePreferences: toggleArrayItem(state.cuisinePreferences, cuisine),
              })
            }
            variant="default"
          />
        ))}
      </View>
    </View>
  );

  const renderOccasionStep = () => (
    <View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>When do you usually eat out?</Text>
      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>Select occasions you enjoy</Text>

      <View style={styles.chipsContainer}>
        {OCCASIONS.map((occasion) => (
          <Chip
            key={occasion}
            label={occasion}
            selected={state.occasionPreferences.includes(occasion)}
            onPress={() =>
              setState({
                ...state,
                occasionPreferences: toggleArrayItem(state.occasionPreferences, occasion),
              })
            }
            variant="default"
          />
        ))}
      </View>
    </View>
  );

  const renderDietaryStep = () => (
    <View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>Any dietary needs?</Text>
      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>We'll find places that suit you</Text>

      <View style={styles.chipsContainer}>
        {DIETARY.map((restriction) => (
          <Chip
            key={restriction}
            label={restriction}
            selected={state.dietaryRestrictions.includes(restriction)}
            onPress={() =>
              setState({
                ...state,
                dietaryRestrictions: toggleArrayItem(
                  state.dietaryRestrictions,
                  restriction
                ),
              })
            }
            variant="default"
          />
        ))}
      </View>
    </View>
  );

  const renderBudgetStep = () => (
    <View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>What's your budget?</Text>
      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>Select your typical price range</Text>

      <View style={styles.budgetContainer}>
        {BUDGET_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.budgetOption,
              {
                backgroundColor: state.budgetRange === option.value ? colors.primary : colors.surface,
                borderColor: state.budgetRange === option.value ? colors.primary : colors.surfaceBorder,
              }
            ]}
            onPress={() => setState({ ...state, budgetRange: option.value })}
          >
            <Text
              style={[
                styles.budgetLabel,
                {
                  color: state.budgetRange === option.value ? '#fff' : colors.text,
                }
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const steps = [renderCuisineStep, renderOccasionStep, renderDietaryStep, renderBudgetStep];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.progressContainer, { borderBottomColor: colors.divider }]}>
        <View style={styles.progressIndicator}>
          {[0, 1, 2, 3].map((index) => (
            <LinearGradient
              key={index}
              colors={
                index <= step
                  ? [colors.primary, colors.primaryDark]
                  : [colors.surface, colors.surface]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.progressDot,
                {
                  borderColor: index <= step ? colors.primary : colors.surfaceBorder,
                }
              ]}
            />
          ))}
        </View>
        <Text style={[styles.progressText, { color: colors.textSecondary }]}>
          Step {step + 1} of 4
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {steps[step]()}
      </ScrollView>

      <View style={[styles.buttonContainer, { backgroundColor: colors.background }]}>
        <Button
          variant="ghost"
          size="md"
          onPress={handleSkip}
          disabled={isLoading}
        >
          Skip
        </Button>

        <Button
          variant="primary"
          size="lg"
          onPress={handleNext}
          loading={isLoading}
          disabled={isLoading}
          style={styles.nextButton}
        >
          {step === 3 ? 'Complete' : 'Next'}
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    gap: Spacing.md,
  },
  progressIndicator: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  progressDot: {
    width: 32,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
  },
  progressText: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.semiBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
  },
  stepTitle: {
    fontSize: 32,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.sm,
  },
  stepSubtitle: {
    fontSize: 16,
    fontFamily: Fonts.dmSans.regular,
    marginBottom: Spacing.xl,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  budgetContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
    flexWrap: 'wrap',
  },
  budgetOption: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetLabel: {
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.md,
    alignItems: 'center',
  },
  nextButton: {
    flex: 1,
  },
});
