import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import {
  GroupIcon,
  WalletIcon,
  SettingsIcon,
  BookmarkIcon,
  EditIcon,
  GiftIcon,
  HelpIcon,
  ChevronRightIcon,
  LogoutIcon,
  SunIcon,
  MoonIcon,
} from '../../components/ui/Icons';
import { Spacing, Fonts, BorderRadius } from '../../constants/theme';
import { fetchFlavorTrail, fetchMyTasteCards } from '../../services/social';
import { FlavorTrail } from '../../types/social';

export default function ProfileScreen() {
  const { user, logout, isLoading } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const [flavorTrail, setFlavorTrail] = useState<FlavorTrail | null>(null);
  const [loadingTrail, setLoadingTrail] = useState(false);

  // Load flavor trail data
  useEffect(() => {
    if (user?.id) {
      loadFlavorTrail();
    }
  }, [user?.id]);

  // Reload when screen focuses
  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        loadFlavorTrail();
      }
    }, [user?.id])
  );

  const loadFlavorTrail = async () => {
    if (!user?.id) return;
    try {
      setLoadingTrail(true);
      const data = await fetchFlavorTrail(user.id);
      setFlavorTrail(data);
    } catch (error) {
      console.error('Error loading flavor trail:', error);
    } finally {
      setLoadingTrail(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      {
        text: 'Cancel',
        onPress: () => {},
      },
      {
        text: 'Logout',
        onPress: async () => {
          try {
            await logout();
            router.replace('/(auth)/welcome');
          } catch (error) {
            Alert.alert('Error', 'Failed to logout');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const getInitial = () => {
    return (user?.username || 'U').charAt(0).toUpperCase();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.headerBar}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Profile</Text>
        <TouchableOpacity
          style={[styles.themeToggle, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}
          onPress={toggleTheme}
        >
          {isDark ? (
            <SunIcon size={20} color={colors.text} />
          ) : (
            <MoonIcon size={20} color={colors.text} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileSection}>
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarGradient}
          >
            <Text style={styles.avatarText}>{getInitial()}</Text>
          </LinearGradient>
          <Text style={[styles.username, { color: colors.text }]}>{user?.username || 'User'}</Text>
          <Text style={[styles.email, { color: colors.textSecondary }]}>{user?.email}</Text>
        </View>

        {/* Flavor Trail Section */}
        {loadingTrail ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        ) : flavorTrail ? (
          <>
            {/* Taste Signature */}
            <View style={[styles.tasteSignatureSection, { borderBottomColor: colors.divider }]}>
              <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>Taste Signature</Text>
              {flavorTrail.cuisines_tried.length > 0 ? (
                <View style={styles.cuisineChips}>
                  {flavorTrail.cuisines_tried.slice(0, 3).map((cuisine, idx) => (
                    <LinearGradient
                      key={idx}
                      colors={[colors.primary, colors.primaryLight]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.chip}
                    >
                      <Text style={[styles.chipText, { color: colors.textInverse }]}>{cuisine}</Text>
                    </LinearGradient>
                  ))}
                </View>
              ) : (
                <Text style={[styles.emptyText, { color: colors.textTertiary }]}>No cuisines yet</Text>
              )}
            </View>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
              <View style={[
                styles.statCard,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.cardBorder,
                }
              ]}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {flavorTrail.total_restaurants}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Restaurants</Text>
              </View>
              <View style={[
                styles.statCard,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.cardBorder,
                }
              ]}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {flavorTrail.total_taste_cards}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Taste Cards</Text>
              </View>
              <View style={[
                styles.statCard,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.cardBorder,
                }
              ]}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {flavorTrail.would_go_back_percentage}%
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Would Go Back</Text>
              </View>
            </View>

            {/* Neighborhoods Explored */}
            {flavorTrail.neighborhoods_explored.length > 0 && (
              <View style={[styles.neighborhoodsSection, { borderBottomColor: colors.divider }]}>
                <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>Neighborhoods Explored</Text>
                <View style={styles.neighborhoodList}>
                  {flavorTrail.neighborhoods_explored.slice(0, 5).map((neighborhood, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.neighborhoodTag,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.surfaceBorder,
                        }
                      ]}
                    >
                      <Text style={[styles.neighborhoodText, { color: colors.text }]}>{neighborhood}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        ) : null}

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <MenuItem
            icon={<GroupIcon size={24} color={colors.primary} />}
            label="Friends"
            onPress={() => router.push('/social/friends')}
            colors={colors}
          />

          <MenuItem
            icon={<WalletIcon size={24} color={colors.primary} />}
            label="Balances"
            onPress={() => router.push('/billing/balances')}
            colors={colors}
          />

          <MenuItem
            icon={<SettingsIcon size={24} color={colors.primary} />}
            label="Settings"
            onPress={() => {}}
            colors={colors}
          />

          <MenuItem
            icon={<BookmarkIcon size={24} color={colors.primary} />}
            label="Saved Restaurants"
            onPress={() => {}}
            colors={colors}
          />

          <MenuItem
            icon={<EditIcon size={24} color={colors.primary} />}
            label="My Reviews"
            onPress={() => {}}
            colors={colors}
          />

          <MenuItem
            icon={<GiftIcon size={24} color={colors.primary} />}
            label="Rewards"
            onPress={() => {}}
            colors={colors}
          />

          <MenuItem
            icon={<HelpIcon size={24} color={colors.primary} />}
            label="Help & Support"
            onPress={() => {}}
            colors={colors}
          />
        </View>

        {/* About Section */}
        <View style={[styles.aboutSection, { borderTopColor: colors.divider }]}>
          <Text style={[styles.aboutTitle, { color: colors.text }]}>About</Text>
          <Text style={[styles.aboutText, { color: colors.textSecondary }]}>Halalist v1.0.0</Text>
          <Text style={[styles.aboutText, { color: colors.textSecondary }]}>Made with care for young Muslims</Text>
        </View>
      </ScrollView>

      {/* Logout Button */}
      <View style={[styles.logoutSection, { backgroundColor: colors.background, borderTopColor: colors.divider }]}>
        <Button
          variant="ghost"
          size="lg"
          onPress={handleLogout}
          loading={isLoading}
          disabled={isLoading}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LogoutIcon size={20} color={colors.error} />
            <Text style={{ color: colors.error, fontFamily: 'Outfit_600SemiBold', fontSize: 16 }}>Logout</Text>
          </View>
        </Button>
      </View>
    </SafeAreaView>
  );
}

interface MenuItemProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  colors: any;
}

function MenuItem({ icon, label, onPress, colors }: MenuItemProps) {
  return (
    <TouchableOpacity
      style={[
        styles.menuItem,
        {
          backgroundColor: colors.surface,
          borderColor: colors.surfaceBorder,
        }
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.menuIconContainer}>{icon}</View>
      <Text style={[styles.menuLabel, { color: colors.text }]}>{label}</Text>
      <ChevronRightIcon size={20} color={colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
  },
  themeToggle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 80,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  avatarGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  avatarText: {
    fontSize: 48,
    fontFamily: Fonts.outfit.bold,
    color: '#fff',
  },
  username: {
    fontSize: 26,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.sm,
  },
  email: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },
  menuSection: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  menuIconContainer: {
    marginRight: Spacing.md,
  },
  menuLabel: {
    flex: 1,
    fontSize: 16,
    fontFamily: Fonts.dmSans.semiBold,
  },
  aboutSection: {
    alignItems: 'center',
    paddingTop: Spacing.xl,
    borderTopWidth: 1,
  },
  aboutTitle: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    marginBottom: Spacing.sm,
  },
  aboutText: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    marginBottom: Spacing.xs,
  },
  logoutSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  loadingContainer: {
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tasteSignatureSection: {
    marginBottom: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.bold,
    textTransform: 'uppercase',
    marginBottom: Spacing.md,
    letterSpacing: 1,
  },
  cuisineChips: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  chipText: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.semiBold,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
  },
  statValue: {
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: Fonts.dmSans.semiBold,
    textAlign: 'center',
  },
  neighborhoodsSection: {
    marginBottom: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  neighborhoodList: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  neighborhoodTag: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  neighborhoodText: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
  },
});
