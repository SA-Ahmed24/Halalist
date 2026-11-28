/**
 * Group Detail Screen
 * View group members, manage group, and plan outings
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { groupsService } from '../../services/groups';
import { friendsService } from '../../services/friends';
import { Group, Outing, User, Friendship } from '../../types';

export default function GroupDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const groupId = Number(id);

  const [group, setGroup] = useState<Group | null>(null);
  const [outings, setOutings] = useState<Outing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddMembersModal, setShowAddMembersModal] = useState(false);
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<Set<number>>(new Set());
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [addingMembers, setAddingMembers] = useState(false);

  useEffect(() => {
    loadGroupData();
  }, [groupId]);

  const loadGroupData = async () => {
    setLoading(true);
    try {
      const [groupData, outingsData] = await Promise.all([
        groupsService.getGroup(groupId),
        groupsService.getGroupOutings(groupId),
      ]);
      setGroup(groupData);
      setOutings(outingsData);
    } catch (error) {
      console.error('Error loading group data:', error);
      Alert.alert('Error', 'Failed to load group details.');
    } finally {
      setLoading(false);
    }
  };

  const loadFriends = async () => {
    setLoadingFriends(true);
    try {
      const friendsData = await friendsService.getFriends();
      setFriends(friendsData);
      // Initialize selected members with current group members
      if (group?.members) {
        const currentMemberIds = new Set(group.members.map((m) => m.user.id));
        setSelectedMembers(currentMemberIds);
      }
    } catch (error) {
      console.error('Error loading friends:', error);
      Alert.alert('Error', 'Failed to load friends list.');
    } finally {
      setLoadingFriends(false);
    }
  };

  const handleAddMembersPress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowAddMembersModal(true);
    await loadFriends();
  };

  const toggleMemberSelection = (userId: number) => {
    const newSelected = new Set(selectedMembers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedMembers(newSelected);
  };

  const handleConfirmAddMembers = async () => {
    const currentMemberIds = new Set(group?.members?.map((m) => m.user.id) || []);
    const newMemberIds = Array.from(selectedMembers).filter((id) => !currentMemberIds.has(id));

    if (newMemberIds.length === 0) {
      Alert.alert('No new members', 'Select members to add.');
      return;
    }

    setAddingMembers(true);
    try {
      const updatedGroup = await groupsService.addMembers(groupId, newMemberIds);
      setGroup(updatedGroup);
      setShowAddMembersModal(false);
      Alert.alert('Success', `Added ${newMemberIds.length} member(s) to the group!`);
    } catch (error) {
      console.error('Error adding members:', error);
      Alert.alert('Error', 'Failed to add members to group.');
    } finally {
      setAddingMembers(false);
    }
  };

  const handlePlanOuting = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push(`/outings/create?groupId=${groupId}`);
  };

  const handleOutingPress = (outingId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/outings/${outingId}`);
  };

  const handleBackPress = () => {
    router.back();
  };

  const getInitials = (user: User): string => {
    const first = (user.first_name?.[0] || user.email[0] || '?').toUpperCase();
    return first;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planned':
        return colors.info;
      case 'active':
        return colors.primary;
      case 'completed':
        return colors.textLight;
      case 'cancelled':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const renderMembersSection = () => {
    if (!group) return null;

    const isOwner = true; // Placeholder - should check actual ownership

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Members ({group.members?.length || 0})
          </Text>
          {isOwner && (
            <TouchableOpacity onPress={handleAddMembersPress} activeOpacity={0.7}>
              <Text style={styles.addAction}>+ Add</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.membersScroll}
          contentContainerStyle={styles.membersScrollContent}
        >
          {group.members?.map((membership) => (
            <View key={membership.id} style={styles.memberItem}>
              <View style={styles.memberAvatarLarge}>
                <Text style={styles.memberAvatarText}>{getInitials(membership.user)}</Text>
              </View>
              <Text style={styles.memberName} numberOfLines={1}>
                {membership.user.first_name || membership.user.email.split('@')[0]}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderOutingsSection = () => {
    const isOwner = true; // Placeholder

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Outings</Text>
          {isOwner && (
            <TouchableOpacity onPress={handlePlanOuting} activeOpacity={0.7}>
              <Text style={styles.addAction}>+ Plan</Text>
            </TouchableOpacity>
          )}
        </View>

        {outings.length === 0 ? (
          <View style={styles.emptyOutings}>
            <Text style={styles.emptyOutingsTitle}>No outings yet</Text>
            <Text style={styles.emptyOutingsSubtitle}>Plan your first one!</Text>
            {isOwner && (
              <TouchableOpacity style={styles.emptyOutingsCTA} onPress={handlePlanOuting}>
                <Text style={styles.emptyOutingsCTAText}>Plan Outing</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={outings}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.outingCard}
                onPress={() => handleOutingPress(item.id)}
                activeOpacity={0.7}
              >
                <View style={styles.outingContent}>
                  <View style={styles.outingInfo}>
                    <Text style={styles.outingRestaurant}>{item.restaurant.name}</Text>
                    <Text style={styles.outingDate}>{formatDate(item.outing_date)}</Text>
                  </View>
                  <View style={styles.outingMeta}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: getStatusColor(item.status) },
                      ]}
                    >
                      <Text style={styles.statusBadgeText}>{item.status}</Text>
                    </View>
                    {item.attendees && (
                      <Text style={styles.attendeeCount}>{item.attendees.length} attending</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
        )}
      </View>
    );
  };

  const renderAddMembersModal = () => {
    const currentMemberIds = new Set(group?.members?.map((m) => m.user.id) || []);
    const availableFriends = friends.filter(
      (friendship) =>
        friendship.other_user &&
        !currentMemberIds.has(
          typeof friendship.other_user === 'object' ? friendship.other_user.id : friendship.other_user
        )
    );

    return (
      <Modal
        visible={showAddMembersModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddMembersModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddMembersModal(false)}>
              <Text style={styles.modalCloseText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Members</Text>
            <TouchableOpacity
              onPress={handleConfirmAddMembers}
              disabled={addingMembers}
              activeOpacity={0.7}
            >
              {addingMembers ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={styles.modalConfirmText}>Add</Text>
              )}
            </TouchableOpacity>
          </View>

          {loadingFriends ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : availableFriends.length === 0 ? (
            <View style={styles.centerContainer}>
              <Text style={styles.emptyModalText}>No friends to add</Text>
            </View>
          ) : (
            <FlatList
              data={availableFriends}
              renderItem={({ item }) => {
                const friendUser =
                  typeof item.other_user === 'object' ? item.other_user : null;
                if (!friendUser) return null;

                const isSelected = selectedMembers.has(friendUser.id);

                return (
                  <TouchableOpacity
                    style={styles.friendCheckItem}
                    onPress={() => toggleMemberSelection(friendUser.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.friendCheckContent}>
                      <View style={styles.friendCheckAvatar}>
                        <Text style={styles.friendCheckAvatarText}>{getInitials(friendUser)}</Text>
                      </View>
                      <View style={styles.friendCheckDetails}>
                        <Text style={styles.friendCheckName}>
                          {friendUser.first_name || friendUser.email}
                        </Text>
                        <Text style={styles.friendCheckEmail}>{friendUser.email}</Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.checkbox,
                        isSelected && styles.checkboxSelected,
                      ]}
                    >
                      {isSelected && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                  </TouchableOpacity>
                );
              }}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.friendCheckList}
            />
          )}
        </SafeAreaView>
      </Modal>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Group not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} activeOpacity={0.7}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{group.name}</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {renderMembersSection()}
        {renderOutingsSection()}
      </ScrollView>

      {/* Add Members Modal */}
      {renderAddMembersModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    fontSize: fontSize.xxl,
    color: colors.primary,
    fontWeight: fontWeight.bold,
  },
  headerTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingVertical: spacing.lg,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  addAction: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  membersScroll: {
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  membersScrollContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  memberItem: {
    alignItems: 'center',
    minWidth: 80,
  },
  memberAvatarLarge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  memberAvatarText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  memberName: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyOutings: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyOutingsTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptyOutingsSubtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  emptyOutingsCTA: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  emptyOutingsCTAText: {
    color: colors.white,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  outingCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  outingContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  outingInfo: {
    flex: 1,
  },
  outingRestaurant: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  outingDate: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  outingMeta: {
    alignItems: 'flex-end',
    marginLeft: spacing.md,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  statusBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.white,
    textTransform: 'capitalize',
  },
  attendeeCount: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalCloseText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    fontWeight: fontWeight.semibold,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  modalConfirmText: {
    fontSize: fontSize.md,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  friendCheckList: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  friendCheckItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  friendCheckContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  friendCheckAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  friendCheckAvatarText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  friendCheckDetails: {
    flex: 1,
  },
  friendCheckName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  friendCheckEmail: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    fontSize: fontSize.md,
    color: colors.white,
    fontWeight: fontWeight.bold,
  },
  emptyModalText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  errorText: {
    fontSize: fontSize.md,
    color: colors.error,
  },
});
