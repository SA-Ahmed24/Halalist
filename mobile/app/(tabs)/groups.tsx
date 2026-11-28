import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { groupsService } from '../../services/groups';
import { Group } from '../../types/groups';
import { PlusIcon, GroupIcon, ChevronRightIcon } from '../../components/ui/Icons';

export default function GroupsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGroups();
  }, []);

  const loadGroups = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await groupsService.listGroups();
      setGroups(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      console.error('Error loading groups:', err);
      setError('Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const response = await groupsService.listGroups();
      setGroups(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      console.error('Error refreshing groups:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleGroupPress = (groupId: string) => {
    router.push(`/group/${groupId}`);
  };

  const handleCreateGroup = () => {
    router.push('/group/create');
  };

  const getGroupInitial = (name: string): string => {
    return name.charAt(0).toUpperCase();
  };

  const getGradientColors = (index: number): [string, string] => {
    const gradients = [
      [colors.gradient1, colors.primaryLight],
      [colors.accent, colors.gradient3],
      [colors.gradient2, colors.coral],
      [colors.gradient1, colors.gradient3],
    ];
    return gradients[index % gradients.length] as [string, string];
  };

  const renderGroupCard = ({ item, index }: { item: Group; index: number }) => (
    <TouchableOpacity
      style={[styles.groupCard, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}
      onPress={() => handleGroupPress(item.id)}
      activeOpacity={0.7}
    >
      {item.photo_url ? (
        <Image
          source={{ uri: item.photo_url }}
          style={styles.groupPhoto}
        />
      ) : (
        <LinearGradient
          colors={getGradientColors(index)}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.groupPhoto}
        >
          <Text style={[styles.groupInitial]}>
            {getGroupInitial(item.name)}
          </Text>
        </LinearGradient>
      )}

      <View style={styles.groupContent}>
        <Text style={[styles.groupName, { color: colors.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        {item.description && (
          <Text style={[styles.groupDescription, { color: colors.textSecondary }]} numberOfLines={1}>
            {item.description}
          </Text>
        )}
        <Text style={[styles.memberCount, { color: colors.textTertiary }]}>
          {item.member_count} {item.member_count === 1 ? 'member' : 'members'}
        </Text>
      </View>

      <View style={styles.groupArrow}>
        <ChevronRightIcon size={20} color={colors.textTertiary} strokeWidth={2} />
      </View>
    </TouchableOpacity>
  );

  const emptyState = groups.length === 0 && !loading;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>My Groups</Text>
      </View>

      {error && (
        <View style={[styles.errorBanner, { backgroundColor: colors.errorBg, borderColor: colors.errorText }]}>
          <Text style={[styles.errorText, { color: colors.errorText }]}>{error}</Text>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={groups}
          renderItem={({ item, index }) => renderGroupCard({ item, index })}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          scrollEnabled={true}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          ListEmptyComponent={
            emptyState ? (
              <View style={styles.emptyContainer}>
                <View style={[styles.emptyIconContainer, { backgroundColor: colors.glowPrimary }]}>
                  <GroupIcon size={48} color={colors.primary} strokeWidth={1.5} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>No Groups Yet</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  Create your first group to plan outings together!
                </Text>
              </View>
            ) : null
          }
        />
      )}

      <LinearGradient
        colors={[colors.gradient1, colors.gradient2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.fabGradient, Shadows.lg]}
      >
        <TouchableOpacity style={styles.fab} onPress={handleCreateGroup} activeOpacity={0.8}>
          <PlusIcon size={28} color={colors.textInverse} strokeWidth={2.5} />
        </TouchableOpacity>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: 36,
    fontFamily: Fonts.outfit.bold,
    letterSpacing: -0.5,
  },
  errorBanner: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  errorText: {
    fontFamily: Fonts.dmSans.regular,
    fontSize: 14,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 80,
    flexGrow: 1,
  },
  groupCard: {
    flexDirection: 'row',
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    ...Shadows.md,
  },
  groupPhoto: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  groupInitial: {
    fontSize: 32,
    fontFamily: Fonts.outfit.bold,
    color: '#FFFFFF',
  },
  groupContent: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    justifyContent: 'center',
  },
  groupName: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.xs,
  },
  groupDescription: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    marginBottom: Spacing.xs,
  },
  memberCount: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
  },
  groupArrow: {
    justifyContent: 'center',
    paddingRight: Spacing.md,
  },
  fabGradient: {
    position: 'absolute',
    bottom: Spacing.lg,
    right: Spacing.lg,
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  fab: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    minHeight: 300,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    textAlign: 'center',
  },
});
