import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../utils/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../utils/theme';
import { preferencesService } from '../../services/preferences';
import { restaurantService } from '../../services/restaurants';
import SectionHeader from '../../components/SectionHeader';
import { UserPreferences } from '../../types';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const [likedCount, setLikedCount] = useState(0);
  const [friendsCount, setFriendsCount] = useState(0);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      await Promise.all([loadStats(), loadPreferences()]);
    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await loadProfileData();
    } finally {
      setRefreshing(false);
    }
  };

  const loadStats = async () => {
    try {
      const restaurants = await restaurantService.getRestaurants();
      const liked = restaurants.filter(r => !!r.is_liked);
      setLikedCount(liked.length);
      // TODO: Phase 2 - Implement friends count fetching
      setFriendsCount(0);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadPreferences = async () => {
    try {
      const prefs = await preferencesService.getPreferences();
      setPreferences(prefs);
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const handleLogout = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logout();
    router.replace('/(auth)/login');
  };

  const handleEditPreferences = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/(auth)/onboarding');
  };

  const handleEditProfile = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Navigate to edit profile screen
  };

  const handleNotifications = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Navigate to notifications settings
  };

  const handleRestaurantDashboard = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Phase 4 - Navigate to restaurant dashboard
  };

  const handleBalances = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Phase 3 - Navigate to balances screen
  };

  const handleAboutHalalist = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Navigate to about screen with version info
  };

  const getInitials = (): string => {
    if (!user) return '';
    const firstInitial = user.first_name?.charAt(0) || '';
    const lastInitial = user.last_name?.charAt(0) || '';
    return (firstInitial + lastInitial).toUpperCase();
  };

  const renderPreferenceChips = () => {
    if (!preferences) return null;

    const chips: React.ReactNode[] = [];

    // Favorite cuisines
    if (preferences.favorite_cuisines && preferences.favorite_cuisines.length > 0) {
      preferences.favorite_cuisines.forEach((cuisine, idx) => (
        <View key={`cuisine-${idx}`} style={[styles.chip, styles.chipEmerald]}>
          <Text style={styles.chipText}>{cuisine}</Text>
        </View>
      ));
    }

    // Halal type preferences
    if (preferences.preferred_halal_types && preferences.preferred_halal_types.length > 0) {
      preferences.preferred_halal_types.forEach((type, idx) => {
        let chipColor = styles.chipHalal;
        if (type === 'hand_slaughter') chipColor = styles.chipHalalHand;
        else if (type === 'machine_slaughter') chipColor = styles.chipHalalMachine;
        else if (type === 'halal_certified') chipColor = styles.chipHalalCertified;
        else if (type === 'muslim_owned') chipColor = styles.chipHalalOwned;

        return (
          <View key={`halal-${idx}`} style={[styles.chip, chipColor]}>
            <Text style={styles.chipText}>{type.replace(/_/g, ' ')}</Text>
          </View>
        );
      });
    }

    // Price preference
    if (preferences.price_preference !== null && preferences.price_preference !== undefined) {
      const priceDisplay = '$'.repeat(Math.max(1, Math.min(4, preferences.price_preference)));
      chips.push(
        <View key="price" style={[styles.chip, styles.chipPrice]}>
          <Text style={styles.chipText}>{priceDisplay}</Text>
        </View>
      );
    }

    // Dining occasions
    if (preferences.dining_occasions && preferences.dining_occasions.length > 0) {
      preferences.dining_occasions.forEach((occasion, idx) => (
        <View key={`occasion-${idx}`} style={[styles.chip, styles.chipGray]}>
          <Text style={styles.chipText}>{occasion}</Text>
        </View>
      ));
    }

    return chips.length > 0 ? chips : null;
  };

  const getFullName = (): string => {
    return user?.full_name || `${user?.first_name} ${user?.last_name}` || '';
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Profile Header */}
        {user && (
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>{getInitials()}</Text>
            </View>
            <Text style={styles.fullName}>{getFullName()}</Text>
            <Text style={styles.email}>{user.email}</Text>
            {user.bio && <Text style={styles.bio}>{user.bio}</Text>}
          </View>
        )}

        {/* Stats Row */}
        {!loading && (
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{likedCount}</Text>
              <Text style={styles.statLabel}>Liked</Text>
              <Text style={styles.statEmoji}>❤️</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{friendsCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
              <Text style={styles.statEmoji}>👥</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Outings</Text>
              <Text style={styles.statEmoji}>🍴</Text>
            </View>
          </View>
        )}

        {/* Preferences Section */}
        {!loading && preferences && (
          <View style={styles.section}>
            <SectionHeader
              title="Your Preferences"
              actionText="Edit"
              onAction={handleEditPreferences}
            />
            <View style={styles.chipsContainer}>
              {renderPreferenceChips()}
            </View>
          </View>
        )}

        {/* Settings Section */}
        <View style={styles.section}>
          <SectionHeader title="Settings" />

          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleEditProfile}
            activeOpacity={0.6}
          >
            <Text style={styles.settingIcon}>📧</Text>
            <Text style={styles.settingLabel}>Edit Profile</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleNotifications}
            activeOpacity={0.6}
          >
            <Text style={styles.settingIcon}>🔔</Text>
            <Text style={styles.settingLabel}>Notifications</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>

          {user?.is_restaurant_owner && (
            <TouchableOpacity
              style={styles.settingRow}
              onPress={handleRestaurantDashboard}
              activeOpacity={0.6}
            >
              <Text style={styles.settingIcon}>🏪</Text>
              <Text style={styles.settingLabel}>Restaurant Dashboard</Text>
              <Text style={styles.settingChevron}>›</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleBalances}
            activeOpacity={0.6}
          >
            <Text style={styles.settingIcon}>💰</Text>
            <Text style={styles.settingLabel}>Balances</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleAboutHalalist}
            activeOpacity={0.6}
          >
            <Text style={styles.settingIcon}>📋</Text>
            <Text style={styles.settingLabel}>About Halalist</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },

  // Profile Header
  profileHeader: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  fullName: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.secondary,
    marginBottom: spacing.sm,
  },
  email: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  bio: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    maxWidth: '100%',
  },

  // Stats Row
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xxxl,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  statEmoji: {
    fontSize: 24,
    marginBottom: spacing.xs,
  },
  statNumber: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },

  // Preferences Section
  section: {
    marginBottom: spacing.xxxl,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    marginBottom: spacing.sm,
  },
  chipEmerald: {
    backgroundColor: colors.primary,
  },
  chipHalal: {
    backgroundColor: colors.primary,
  },
  chipHalalHand: {
    backgroundColor: colors.halalHand,
  },
  chipHalalMachine: {
    backgroundColor: colors.halalMachine,
  },
  chipHalalCertified: {
    backgroundColor: colors.halalCertified,
  },
  chipHalalOwned: {
    backgroundColor: colors.halalMuslimOwned,
  },
  chipPrice: {
    backgroundColor: colors.primary,
  },
  chipGray: {
    backgroundColor: colors.textLight,
  },
  chipText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.white,
  },

  // Settings Section
  settingRow: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  settingIcon: {
    fontSize: 20,
    marginRight: spacing.lg,
  },
  settingLabel: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
  },
  settingChevron: {
    fontSize: fontSize.xl,
    color: colors.textSecondary,
  },

  // Logout Button
  logoutButton: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  logoutText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.error,
  },
});

