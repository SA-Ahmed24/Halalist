import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../utils/colors';
import { restaurantService } from '../../services/restaurants';
import AnimatedStat from '../../components/AnimatedStat';
import Avatar from '../../components/Avatar';
import AchievementBadge from '../../components/AchievementBadge';
import StreakBadge from '../../components/StreakBadge';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [likedCount, setLikedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quickPickStreak, setQuickPickStreak] = useState(5);
  
  const achievements = [
    {
      icon: '⚡',
      title: 'Quick Pick Master',
      description: 'Used Quick Pick 10 times',
      unlocked: true,
    },
    {
      icon: '❤️',
      title: 'Food Lover',
      description: 'Liked 25 restaurants',
      unlocked: likedCount >= 25,
      progress: likedCount,
      maxProgress: 25,
    },
    {
      icon: '🌍',
      title: 'Explorer',
      description: 'Tried 5 different cuisines',
      unlocked: false,
      progress: 3,
      maxProgress: 5,
    },
    {
      icon: '👥',
      title: 'Social Butterfly',
      description: 'Added 5 friends',
      unlocked: false,
      progress: 2,
      maxProgress: 5,
    },
  ];

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      // Get all restaurants and count liked ones
      const restaurants = await restaurantService.getRestaurants();
      const liked = restaurants.filter(r => r.is_liked === true || r.is_liked === 'true');
      setLikedCount(liked.length);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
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

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {user && (
          <View style={styles.profileSection}>
            <Avatar user={user} size={100} />
            <Text style={styles.name}>
              {user.full_name || `${user.first_name} ${user.last_name}`}
            </Text>
            <Text style={styles.email}>{user.email}</Text>
            
            {/* Quick Pick Streak */}
            <View style={styles.streakContainer}>
              <StreakBadge streak={quickPickStreak} size="medium" />
            </View>
          </View>
        )}

        {/* Stats Section */}
        {!loading && (
          <View style={styles.statsSection}>
            <Text style={styles.statsTitle}>Your Stats 📊</Text>
            <View style={styles.statsRow}>
              <AnimatedStat
                value={likedCount}
                label="Liked Restaurants"
                icon="❤️"
                color={colors.primary}
              />
              <AnimatedStat
                value={0}
                label="Friends"
                icon="👥"
                color={colors.accent}
              />
            </View>
          </View>
        )}

        {/* Achievements Section */}
        <View style={styles.achievementsSection}>
          <Text style={styles.achievementsTitle}>Achievements 🏆</Text>
          <View style={styles.achievementsGrid}>
            {achievements.map((achievement, index) => (
              <AchievementBadge
                key={index}
                icon={achievement.icon}
                title={achievement.title}
                description={achievement.description}
                unlocked={achievement.unlocked}
                progress={achievement.progress}
                maxProgress={achievement.maxProgress}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={handleEditPreferences}
            activeOpacity={0.7}
          >
            <Text style={styles.menuButtonIcon}>⚙️</Text>
            <Text style={styles.menuButtonText}>Edit Preferences</Text>
            <Text style={styles.menuButtonArrow}>→</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutText}>Logout</Text>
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
    padding: 20,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: 32,
    paddingBottom: 32,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  streakContainer: {
    marginTop: 20,
  },
  achievementsSection: {
    marginBottom: 32,
  },
  achievementsTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginHorizontal: -8,
  },
  statsSection: {
    marginBottom: 32,
  },
  statsTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -8,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  email: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: 24,
  },
  menuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  menuButtonIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  menuButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  menuButtonArrow: {
    fontSize: 20,
    color: colors.textSecondary,
  },
  logoutButton: {
    backgroundColor: colors.error,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  logoutText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});

