import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import { FoodPlateIcon, SparkleIcon } from '../../components/ui/Icons';
import { Spacing, Fonts, BorderRadius } from '../../constants/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const pulseAnim = new Animated.Value(1);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo/Branding Section */}
        <View style={styles.brandingSection}>
          <Animated.View style={[styles.logoContainer, { transform: [{ scale: pulseAnim }] }]}>
            <LinearGradient
              colors={[colors.primary, colors.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconGradient}
            >
              <FoodPlateIcon size={60} color="#fff" />
            </LinearGradient>
          </Animated.View>

          <LinearGradient
            colors={[colors.primary, colors.primaryDark, colors.primaryLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.appNameGradient}
          >
            <Text style={[styles.appName, { color: '#fff' }]}>Halalist</Text>
          </LinearGradient>

          <Text style={[styles.tagline, { color: colors.primary }]}>Stop scrolling, start eating.</Text>
        </View>

        {/* Description */}
        <View style={styles.descriptionSection}>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Discover authentic halal restaurants curated for young Muslims in the GTA.
            Your next favorite meal is just a tap away.
          </Text>
        </View>

        {/* Decorative elements */}
        <View
          style={[
            styles.decorativeBox,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
            }
          ]}
        >
          <LinearGradient
            colors={[colors.gradient1, colors.gradient2, colors.gradient3]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.decorativeGradient}
          >
            <SparkleIcon size={48} color={colors.textInverse} />
            <Text style={[styles.decorativeText, { color: colors.textInverse }]}>
              Curated for You
            </Text>
          </LinearGradient>
        </View>
      </ScrollView>

      {/* Buttons */}
      <View style={styles.buttonSection}>
        <Button
          variant="primary"
          size="lg"
          onPress={() => router.push('/(auth)/register')}
        >
          Get Started
        </Button>

        <Button
          variant="secondary"
          size="lg"
          onPress={() => router.push('/(auth)/login')}
        >
          I have an account
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
  },
  brandingSection: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  logoContainer: {
    marginBottom: Spacing.lg,
  },
  iconGradient: {
    width: 100,
    height: 100,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  appNameGradient: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 16,
    marginBottom: Spacing.sm,
  },
  appName: {
    fontSize: 56,
    fontFamily: Fonts.outfit.bold,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 18,
    fontFamily: Fonts.dmSans.medium,
    fontStyle: 'italic',
  },
  descriptionSection: {
    marginBottom: Spacing.xxl,
    alignItems: 'center',
  },
  description: {
    fontSize: 16,
    fontFamily: Fonts.dmSans.regular,
    textAlign: 'center',
    lineHeight: 24,
  },
  decorativeBox: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginVertical: Spacing.xl,
    minHeight: 140,
    borderWidth: 1,
    overflow: 'hidden',
  },
  decorativeGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  decorativeText: {
    fontSize: 16,
    fontFamily: Fonts.dmSans.bold,
  },
  buttonSection: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    gap: Spacing.md,
  },
});
