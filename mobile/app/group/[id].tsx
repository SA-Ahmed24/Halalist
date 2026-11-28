import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  FlatList,
  Modal,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { groupsService } from '../../services/groups';
import { Group, Outing } from '../../types/groups';
import { GroupIcon, SparkleIcon } from '../../components/ui/Icons';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [group, setGroup] = useState<Group | null>(null);
  const [outings, setOutings] = useState<Outing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddMember, setShowAddMember] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadGroup();
      loadOutings();
    }
  }, [id]);

  const loadGroup = async () => {
    try {
      const data = await groupsService.getGroup(id!);
      setGroup(data);
    } catch (err: any) {
      if (err?.response?.status !== 404) {
        console.error('Error loading group:', err);
      }
      setError('Group not found');
    }
  };

  const loadOutings = async () => {
    try {
      setLoading(true);
      const response = await groupsService.listOutings(id!);
      setOutings(Array.isArray(response) ? response : response.results || []);
    } catch (err: any) {
      if (err?.response?.status !== 404) {
        console.error('Error loading outings:', err);
      }
      setOutings([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePlanOuting = () => {
    router.push({
      pathname: '/outing/create',
      params: { groupId: id },
    });
  };

  const handleAddMember = () => {
    setShowAddMember(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const renderOutingItem = ({ item }: { item: Outing }) => (
    <TouchableOpacity
      style={dynamicStyles.outingCard}
      onPress={() => router.push({ pathname: `/outing/${item.id}`, params: { groupId: id } })}
      activeOpacity={0.7}
    >
      <View style={dynamicStyles.outingHeader}>
        <View>
          <Text style={dynamicStyles.outingTitle}>{item.title}</Text>
          <Text style={dynamicStyles.outingRestaurant}>
            {item.restaurant?.name || 'Restaurant'}
          </Text>
        </View>
        <View
          style={[
            dynamicStyles.statusBadge,
            item.status === 'completed' && dynamicStyles.statusCompleted,
            item.status === 'active' && dynamicStyles.statusActive,
          ]}
        >
          <Text style={dynamicStyles.statusText}>{item.status}</Text>
        </View>
      </View>
      <Text style={dynamicStyles.outingDate}>📅 {formatDate(item.date)}</Text>
    </TouchableOpacity>
  );

  const dynamicStyles = createStyles(colors);

  if (!group) {
    return (
      <SafeAreaView style={dynamicStyles.container}>
        <View style={dynamicStyles.centerContent}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <Text style={dynamicStyles.errorText}>Failed to load group</Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={dynamicStyles.container}>
      <ScrollView style={dynamicStyles.content} showsVerticalScrollIndicator={false}>
        {/* Group Header */}
        <View style={dynamicStyles.headerSection}>
          {group.photo_url ? (
            <Image source={{ uri: group.photo_url }} style={dynamicStyles.groupImage} />
          ) : (
            <View style={dynamicStyles.groupImagePlaceholder}>
              <GroupIcon size={80} color={colors.primary} />
            </View>
          )}

          <View style={dynamicStyles.groupInfo}>
            <Text style={dynamicStyles.groupName}>{group.name}</Text>
            {group.description && (
              <Text style={dynamicStyles.groupDescription}>{group.description}</Text>
            )}
            <Text style={dynamicStyles.memberCountText}>
              {group.member_count} {group.member_count === 1 ? 'member' : 'members'}
            </Text>
          </View>
        </View>

        {/* Members Section */}
        <View style={dynamicStyles.section}>
          <View style={dynamicStyles.sectionHeader}>
            <Text style={dynamicStyles.sectionTitle}>Members</Text>
            <TouchableOpacity
              style={dynamicStyles.addMemberButton}
              onPress={handleAddMember}
              activeOpacity={0.7}
            >
              <Text style={dynamicStyles.addMemberText}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {group.members && group.members.length > 0 && (
            <View style={dynamicStyles.membersList}>
              {group.members.map((member, index) => (
                <View
                  key={member.id}
                  style={[
                    dynamicStyles.memberAvatar,
                    { marginLeft: index === 0 ? 0 : -Spacing.lg },
                    { zIndex: group.members!.length - index },
                  ]}
                >
                  {member.user?.avatar ? (
                    <Image
                      source={{ uri: member.user.avatar }}
                      style={dynamicStyles.memberImage}
                    />
                  ) : (
                    <View style={dynamicStyles.memberImagePlaceholder}>
                      <Text style={dynamicStyles.memberInitial}>
                        {member.user?.firstName?.[0] || member.user?.username?.[0] || '?'}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Outings Section */}
        <View style={dynamicStyles.section}>
          <Text style={dynamicStyles.sectionTitle}>Outings</Text>
          {outings.length > 0 ? (
            <FlatList
              data={outings}
              renderItem={renderOutingItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              style={dynamicStyles.outingsList}
            />
          ) : (
            <Text style={dynamicStyles.noOutingsText}>
              No outings yet. Plan your first outing!
            </Text>
          )}
        </View>

        {/* Group Moments Section - Placeholder */}
        <View style={dynamicStyles.section}>
          <Text style={dynamicStyles.sectionTitle}>Group Moments</Text>
          <Text style={dynamicStyles.noOutingsText}>
            Moments from completed outings will appear here
          </Text>
        </View>

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>

      {/* Plan Outing Button */}
      <TouchableOpacity
        style={dynamicStyles.planButton}
        onPress={handlePlanOuting}
        activeOpacity={0.8}
      >
        <SparkleIcon size={20} color={colors.surface} />
        <Text style={dynamicStyles.planButtonText}>Plan Outing</Text>
      </TouchableOpacity>

      {/* Add Member Modal */}
      <Modal visible={showAddMember} transparent={true} animationType="slide">
        <View style={dynamicStyles.modalOverlay}>
          <View style={dynamicStyles.modalContent}>
            <View style={dynamicStyles.modalHeader}>
              <Text style={dynamicStyles.modalTitle}>Add Member</Text>
              <TouchableOpacity onPress={() => setShowAddMember(false)}>
                <Text style={dynamicStyles.modalCloseButton}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={dynamicStyles.modalMessage}>
              Add members from your friends list (coming soon)
            </Text>
            <TouchableOpacity
              style={dynamicStyles.modalCloseTouchable}
              onPress={() => setShowAddMember(false)}
            >
              <Text style={dynamicStyles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    fontFamily: Fonts.dmSans.regular,
    color: colors.error,
  },
  headerSection: {
    backgroundColor: colors.surface,
    paddingBottom: Spacing.lg,
  },
  groupImage: {
    width: '100%',
    height: 240,
  },
  groupImagePlaceholder: {
    width: '100%',
    height: 240,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  groupInfo: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  groupName: {
    fontSize: 24,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
    marginBottom: Spacing.xs,
  },
  groupDescription: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  memberCountText: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.medium,
    color: colors.primary,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
  },
  addMemberButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.md,
  },
  addMemberText: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
  },
  membersList: {
    flexDirection: 'row',
    height: 60,
    marginVertical: Spacing.md,
  },
  memberAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: colors.surface,
    overflow: 'hidden',
  },
  memberImage: {
    width: '100%',
    height: '100%',
  },
  memberImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.accentLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberInitial: {
    fontSize: 18,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
  },
  outingsList: {
    marginBottom: Spacing.md,
  },
  outingCard: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadows.sm,
  },
  outingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  outingTitle: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.xs,
  },
  outingRestaurant: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },
  outingDate: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textTertiary,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: colors.warning,
    borderRadius: BorderRadius.sm,
  },
  statusActive: {
    backgroundColor: colors.warning,
  },
  statusCompleted: {
    backgroundColor: colors.success,
  },
  statusText: {
    fontSize: 11,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
    textTransform: 'capitalize',
  },
  noOutingsText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  planButton: {
    position: 'absolute',
    bottom: Spacing.lg,
    right: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.xl,
    ...Shadows.lg,
  },
  planButtonText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
    marginLeft: Spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
  },
  modalCloseButton: {
    fontSize: 24,
    color: colors.textSecondary,
  },
  modalMessage: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  modalCloseTouchable: {
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
  },
  modalCloseButtonText: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
    textAlign: 'center',
  },
});

const dynamicStyles = createStyles({} as any);
