import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import Button from '../../components/ui/Button';
import {
  searchUsers,
  sendFriendRequest,
  fetchFriendsList,
  fetchPendingFriendRequests,
  respondToFriendRequest,
  removeFriend,
} from '../../services/social';
import { Friend, FriendRequest } from '../../types/social';
import { ProfileIcon, GroupIcon, BellIcon, SearchIcon, CheckCircleIcon } from '../../components/ui/Icons';

type TabType = 'friends' | 'requests' | 'search';

export default function FriendsScreen() {
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('friends');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Friend[]>([]);
  const [requestingIds, setRequestingIds] = useState<Set<string>>(new Set());
  const [respondingIds, setRespondingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Reload when screen focuses
  useFocusEffect(
    useCallback(() => {
      loadInitialData();
    }, [])
  );

  const loadInitialData = async () => {
    setLoading(true);
    try {
      await Promise.all([loadFriends(), loadPendingRequests()]);
    } finally {
      setLoading(false);
    }
  };

  const loadFriends = async () => {
    try {
      const response = await fetchFriendsList(1, 50);
      const data = Array.isArray(response) ? response : response.results || [];
      setFriends(data);
    } catch (error) {
      console.error('Error loading friends:', error);
      setFriends([]);
    }
  };

  const loadPendingRequests = async () => {
    try {
      const response = await fetchPendingFriendRequests();
      const data = Array.isArray(response) ? response : response.results || [];
      setPendingRequests(data);
    } catch (error) {
      console.error('Error loading pending requests:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadInitialData();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);

      if (query.trim().length < 2) {
        setSearchResults([]);
        return;
      }

      try {
        setSearching(true);
        const response = await searchUsers(query, 20);
        const data = Array.isArray(response) ? response : response.results || [];
        setSearchResults(data);
      } catch (error) {
        console.error('Error searching users:', error);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    },
    []
  );

  const handleSendFriendRequest = async (userId: string) => {
    try {
      setRequestingIds((prev) => new Set([...prev, userId]));
      await sendFriendRequest({ receiver_id: userId });
      Alert.alert('Success', 'Friend request sent!');
      setSearchResults((prev) =>
        prev.filter((user) => user.id !== userId)
      );
    } catch (error) {
      console.error('Error sending friend request:', error);
      Alert.alert('Error', 'Failed to send friend request');
    } finally {
      setRequestingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const handleRespondToRequest = async (requestId: string, action: 'accept' | 'decline') => {
    try {
      setRespondingIds((prev) => new Set([...prev, requestId]));
      await respondToFriendRequest({ request_id: requestId, action });
      Alert.alert('Success', `Request ${action}ed!`);
      await loadPendingRequests();
      if (action === 'accept') {
        await loadFriends();
      }
    } catch (error) {
      console.error('Error responding to request:', error);
      Alert.alert('Error', `Failed to ${action} request`);
    } finally {
      setRespondingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(requestId);
        return newSet;
      });
    }
  };

  const handleRemoveFriend = async (userId: string) => {
    Alert.alert('Remove Friend', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Remove',
        onPress: async () => {
          try {
            await removeFriend(userId);
            await loadFriends();
            Alert.alert('Success', 'Friend removed');
          } catch (error) {
            console.error('Error removing friend:', error);
            Alert.alert('Error', 'Failed to remove friend');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const renderFriendItem = ({ item }: { item: Friend }) => (
    <View style={[dynamicStyles.friendItem, Shadows.sm]}>
      <View style={dynamicStyles.friendAvatar}>
        <ProfileIcon size={20} color={colors.primary} />
      </View>
      <View style={dynamicStyles.friendContent}>
        <Text style={dynamicStyles.friendName} numberOfLines={1}>
          {item.username}
        </Text>
        {item.compatibility !== undefined && (
          <Text style={dynamicStyles.compatibility}>
            {item.compatibility}% compatible
          </Text>
        )}
      </View>
      <TouchableOpacity
        style={dynamicStyles.removeButton}
        onPress={() => handleRemoveFriend(item.id)}
      >
        <Text style={dynamicStyles.removeIcon}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  const renderRequestItem = ({ item }: { item: FriendRequest }) => (
    <View style={[dynamicStyles.requestItem, Shadows.sm]}>
      <View style={dynamicStyles.friendAvatar}>
        <ProfileIcon size={20} color={colors.primary} />
      </View>
      <View style={dynamicStyles.requestContent}>
        <Text style={dynamicStyles.requestName} numberOfLines={1}>
          {item.sender?.username || 'Unknown'}
        </Text>
        <Text style={dynamicStyles.requestMeta}>sent you a friend request</Text>
      </View>
      <View style={dynamicStyles.requestActions}>
        <TouchableOpacity
          style={[dynamicStyles.actionButton, dynamicStyles.acceptButton]}
          onPress={() => handleRespondToRequest(item.id, 'accept')}
          disabled={respondingIds.has(item.id)}
        >
          {respondingIds.has(item.id) ? (
            <ActivityIndicator size="small" color={colors.surface} />
          ) : (
            <CheckCircleIcon size={16} color={colors.surface} />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[dynamicStyles.actionButton, dynamicStyles.declineButton]}
          onPress={() => handleRespondToRequest(item.id, 'decline')}
          disabled={respondingIds.has(item.id)}
        >
          {respondingIds.has(item.id) ? (
            <ActivityIndicator size="small" color={colors.text} />
          ) : (
            <Text style={dynamicStyles.actionButtonText}>✕</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSearchItem = ({ item }: { item: Friend }) => (
    <View style={[dynamicStyles.searchItem, Shadows.sm]}>
      <View style={dynamicStyles.friendAvatar}>
        <ProfileIcon size={20} color={colors.primary} />
      </View>
      <View style={dynamicStyles.friendContent}>
        <Text style={dynamicStyles.friendName} numberOfLines={1}>
          {item.username}
        </Text>
        {item.taste_score !== undefined && (
          <Text style={dynamicStyles.tasteScore}>
            Taste score: {item.taste_score}
          </Text>
        )}
      </View>
      <TouchableOpacity
        style={dynamicStyles.addButton}
        onPress={() => handleSendFriendRequest(item.id)}
        disabled={requestingIds.has(item.id)}
      >
        {requestingIds.has(item.id) ? (
          <ActivityIndicator size="small" color={colors.surface} />
        ) : (
          <Text style={dynamicStyles.addButtonText}>+</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderTabContent = () => {
    if (activeTab === 'friends') {
      return (
        <FlatList
          data={friends}
          keyExtractor={(item) => item.id}
          renderItem={renderFriendItem}
          contentContainerStyle={dynamicStyles.listContent}
          ListEmptyComponent={
            !loading ? (
              <View style={dynamicStyles.emptyState}>
                <GroupIcon size={48} color={colors.textSecondary} />
                <Text style={dynamicStyles.emptyTitle}>No Friends Yet</Text>
                <Text style={dynamicStyles.emptySubtitle}>
                  Find friends to share taste cards
                </Text>
              </View>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          scrollEnabled={friends.length > 0}
        />
      );
    }

    if (activeTab === 'requests') {
      return (
        <FlatList
          data={pendingRequests}
          keyExtractor={(item) => item.id}
          renderItem={renderRequestItem}
          contentContainerStyle={dynamicStyles.listContent}
          ListEmptyComponent={
            !loading ? (
              <View style={dynamicStyles.emptyState}>
                <BellIcon size={48} color={colors.textSecondary} />
                <Text style={dynamicStyles.emptyTitle}>No Pending Requests</Text>
                <Text style={dynamicStyles.emptySubtitle}>
                  Your friend requests will appear here
                </Text>
              </View>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          scrollEnabled={pendingRequests.length > 0}
        />
      );
    }

    if (activeTab === 'search') {
      return (
        <>
          <View style={dynamicStyles.searchContainer}>
            <View style={[dynamicStyles.searchInput, Shadows.sm]}>
              <SearchIcon size={16} color={colors.textTertiary} />
              <TextInput
                style={dynamicStyles.searchTextField}
                placeholder="Search users..."
                placeholderTextColor={colors.textTertiary}
                value={searchQuery}
                onChangeText={handleSearch}
              />
            </View>
          </View>

          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            renderItem={renderSearchItem}
            contentContainerStyle={dynamicStyles.listContent}
            ListEmptyComponent={
              !searching && searchQuery.trim().length > 0
                ? (
                    <View style={dynamicStyles.emptyState}>
                      <SearchIcon size={48} color={colors.textSecondary} />
                      <Text style={dynamicStyles.emptyTitle}>No Users Found</Text>
                      <Text style={dynamicStyles.emptySubtitle}>
                        Try a different search
                      </Text>
                    </View>
                  )
                : null
            }
            scrollEnabled={searchResults.length > 0}
            ListFooterComponent={
              searching ? (
                <View style={dynamicStyles.loadingContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                </View>
              ) : null
            }
          />
        </>
      );
    }
  };

  const dynamicStyles = createStyles(colors);

  return (
    <SafeAreaView style={dynamicStyles.container}>
      {/* Tabs */}
      <View style={dynamicStyles.tabsContainer}>
        <TouchableOpacity
          style={[
            dynamicStyles.tab,
            activeTab === 'friends' && dynamicStyles.tabActive,
          ]}
          onPress={() => setActiveTab('friends')}
        >
          <Text
            style={[
              dynamicStyles.tabText,
              activeTab === 'friends' && dynamicStyles.tabTextActive,
            ]}
          >
            Friends ({friends.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            dynamicStyles.tab,
            activeTab === 'requests' && dynamicStyles.tabActive,
          ]}
          onPress={() => setActiveTab('requests')}
        >
          <Text
            style={[
              dynamicStyles.tabText,
              activeTab === 'requests' && dynamicStyles.tabTextActive,
            ]}
          >
            Requests {pendingRequests.length > 0 && `(${pendingRequests.length})`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            dynamicStyles.tab,
            activeTab === 'search' && dynamicStyles.tabActive,
          ]}
          onPress={() => setActiveTab('search')}
        >
          <Text
            style={[
              dynamicStyles.tabText,
              activeTab === 'search' && dynamicStyles.tabTextActive,
            ]}
          >
            Search
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={dynamicStyles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        renderTabContent()
      )}
    </SafeAreaView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },

  tab: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },

  tabActive: {
    borderBottomColor: colors.primary,
  },

  tabText: {
    textAlign: 'center',
    fontSize: 13,
    fontFamily: Fonts.dmSans.semiBold,
    color: colors.textSecondary,
  },

  tabTextActive: {
    color: colors.primary,
  },

  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },

  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: Spacing.sm,
  },

  friendAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },

  friendContent: {
    flex: 1,
  },

  friendName: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    color: colors.text,
    marginBottom: 2,
  },

  compatibility: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },

  tasteScore: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },

  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
  },

  removeIcon: {
    fontSize: 16,
    color: colors.surface,
    fontFamily: Fonts.outfit.bold,
  },

  requestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: Spacing.sm,
  },

  requestContent: {
    flex: 1,
    marginLeft: Spacing.md,
  },

  requestName: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    color: colors.text,
    marginBottom: 2,
  },

  requestMeta: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },

  requestActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },

  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

  acceptButton: {
    backgroundColor: colors.success,
  },

  declineButton: {
    backgroundColor: colors.error,
  },

  actionButtonText: {
    fontSize: 16,
    color: colors.surface,
    fontFamily: Fonts.outfit.bold,
  },

  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },

  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  searchTextField: {
    flex: 1,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    marginLeft: Spacing.sm,
  },

  searchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: Spacing.sm,
  },

  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addButtonText: {
    fontSize: 20,
    color: colors.surface,
    fontFamily: Fonts.outfit.bold,
    marginTop: -2,
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },

  emptyTitle: {
    fontSize: 18,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },

  emptySubtitle: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingContainer: {
    paddingVertical: Spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

const dynamicStyles = createStyles({} as any);
