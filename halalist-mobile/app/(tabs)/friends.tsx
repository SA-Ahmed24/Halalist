/**
 * Friends Screen - Redesigned
 * Manage friends, send requests, view friends' liked restaurants
 * Clean, modern design with improved UX
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Animated,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { friendsService } from '../../services/friends';
import { Friendship, User } from '../../types';

export default function FriendsScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'friends' | 'pending' | 'find'>('friends');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchActive, setSearchActive] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [friendsData, requestsData] = await Promise.all([
        friendsService.getFriends(),
        friendsService.getPendingRequests(),
      ]);

      if (Array.isArray(friendsData)) {
        setFriends(friendsData);
      } else {
        setFriends([]);
      }

      if (Array.isArray(requestsData)) {
        setPendingRequests(requestsData);
      } else {
        setPendingRequests([]);
      }
    } catch (error) {
      console.error('Error loading friends data:', error);
      Alert.alert('Error', 'Failed to load friends. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchActive(false);
      return;
    }

    setSearching(true);
    setSearchActive(true);
    try {
      const response = await friendsService.searchFriends(searchQuery.trim());
      const results = response.results || [];
      setSearchResults(results);

      if (results.length === 0) {
        let message = `No users found matching "${searchQuery.trim()}".`;
        if (response.total_found && response.total_found > 0) {
          message += `\n\nFound ${response.total_found} user(s), but ${response.excluded_count || 0} already have a connection with you.`;
        } else {
          message += '\n\nTry searching by email or name.';
        }
        Alert.alert('No Results', message, [{ text: 'OK' }]);
      }
    } catch (error: any) {
      console.error('Error searching friends:', error);
      const errorMessage = error.response?.data?.error || 'Failed to search users.';
      Alert.alert('Error', errorMessage);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (user: User) => {
    try {
      await friendsService.sendFriendRequest(user.email);
      setSentRequests(prev => new Set(prev).add(user.email));
      Alert.alert('Success', `Friend request sent to ${user.full_name || user.email}!`);
    } catch (error: any) {
      console.error('Error sending friend request:', error);
      const message = error.response?.data?.error || 'Failed to send friend request.';
      Alert.alert('Error', message);
    }
  };

  const handleAcceptRequest = async (friendship: Friendship) => {
    try {
      await friendsService.acceptFriendRequest(friendship.id);
      await loadAllData();
      Alert.alert('Success', 'Friend request accepted!');
    } catch (error: any) {
      console.error('Error accepting friend request:', error);
      Alert.alert('Error', 'Failed to accept friend request.');
    }
  };

  const handleDeclineRequest = async (friendship: Friendship) => {
    try {
      // Note: decline functionality may need to be added to friendsService
      setPendingRequests(pendingRequests.filter(f => f.id !== friendship.id));
      Alert.alert('Request declined');
    } catch (error: any) {
      console.error('Error declining friend request:', error);
      Alert.alert('Error', 'Failed to decline friend request.');
    }
  };

  const handleViewFriendRestaurants = async (friend: User) => {
    try {
      const data = await friendsService.getFriendLikedRestaurants(friend.id);
      Alert.alert(
        `${friend.full_name || friend.email}'s Likes`,
        `${data.total_likes} restaurant${data.total_likes !== 1 ? 's' : ''} liked`,
        [
          { text: 'OK' },
          {
            text: 'View All',
            onPress: () => {
              Alert.alert('Coming Soon', 'Full restaurant list view coming soon!');
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error loading friend restaurants:', error);
      Alert.alert('Error', 'Failed to load friend\'s liked restaurants.');
    }
  };

  const getInitials = (user: User): string => {
    const first = (user.first_name?.[0] || user.email[0] || '?').toUpperCase();
    return first;
  };

  const renderFriendRow = (friendship: Friendship) => {
    const friend = (friendship as any).other_user ||
      (friendship.from_user && typeof friendship.from_user === 'object'
        ? (friendship.from_user.id !== undefined ? friendship.to_user : friendship.from_user)
        : null);

    if (!friend || typeof friend !== 'object') return null;

    return (
      <View key={friendship.id} style={styles.friendRowContainer}>
        <TouchableOpacity
          style={styles.friendRow}
          onPress={() => handleViewFriendRestaurants(friend)}
          activeOpacity={0.7}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(friend)}</Text>
          </View>
          <View style={styles.friendDetails}>
            <Text style={styles.friendName}>{friend.full_name || friend.email}</Text>
            <Text style={styles.friendEmail}>{friend.email}</Text>
          </View>
          <Text style={styles.viewLikesText}>View Likes</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderRequestRow = (friendship: Friendship) => {
    const fromUser = friendship.from_user as User;
    if (!fromUser || typeof fromUser === 'number') return null;

    return (
      <View key={friendship.id} style={styles.friendRowContainer}>
        <View style={styles.friendRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(fromUser)}</Text>
          </View>
          <View style={styles.friendDetails}>
            <Text style={styles.friendName}>{fromUser.full_name || fromUser.email}</Text>
            <Text style={styles.friendEmail}>{fromUser.email}</Text>
          </View>
          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={() => handleAcceptRequest(friendship)}
            >
              <Text style={styles.acceptBtnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.declineBtn}
              onPress={() => handleDeclineRequest(friendship)}
            >
              <Text style={styles.declineBtnText}>Decline</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderSearchResultRow = (user: User) => {
    const hasSent = sentRequests.has(user.email);

    return (
      <View key={user.id} style={styles.friendRowContainer}>
        <View style={styles.friendRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user)}</Text>
          </View>
          <View style={styles.friendDetails}>
            <Text style={styles.friendName}>{user.full_name || user.email}</Text>
            <Text style={styles.friendEmail}>{user.email}</Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, hasSent && styles.addBtnSent]}
            onPress={() => handleSendRequest(user)}
            disabled={hasSent}
          >
            <Text style={[styles.addBtnText, hasSent && styles.addBtnTextSent]}>
              {hasSent ? 'Sent ✓' : 'Add'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderMyFriendsTab = () => {
    if (loading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    if (!friends || friends.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <Text style={styles.emptyStateTitle}>No friends yet</Text>
          <Text style={styles.emptyStateSubtitle}>See what your crew is eating</Text>
          <TouchableOpacity
            style={styles.switchTabButton}
            onPress={() => setActiveTab('find')}
          >
            <Text style={styles.switchTabButtonText}>Find Friends</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <FlatList
        data={friends}
        renderItem={({ item }) => renderFriendRow(item)}
        keyExtractor={(item) => item.id.toString()}
        scrollEnabled={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      />
    );
  };

  const renderRequestsTab = () => {
    if (!pendingRequests || pendingRequests.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <Text style={styles.emptyStateTitle}>No pending requests</Text>
          <Text style={styles.emptyStateSubtitle}>You're all caught up!</Text>
        </View>
      );
    }

    return (
      <FlatList
        data={pendingRequests}
        renderItem={({ item }) => renderRequestRow(item)}
        keyExtractor={(item) => item.id.toString()}
        scrollEnabled={false}
      />
    );
  };

  const renderFindFriendsTab = () => {
    return (
      <View style={styles.findFriendsContainer}>
        <View style={styles.searchBarWrapper}>
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by email or name"
              placeholderTextColor={colors.textLight}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                  setSearchActive(false);
                }}
              >
                <Text style={styles.clearIcon}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSearch}
            disabled={searching}
          >
            {searching ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.searchButtonText}>Search</Text>
            )}
          </TouchableOpacity>
        </View>

        {searchActive ? (
          searchResults.length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <Text style={styles.emptyStateTitle}>No results</Text>
              <Text style={styles.emptyStateSubtitle}>Try a different search</Text>
            </View>
          ) : (
            <FlatList
              data={searchResults}
              renderItem={({ item }) => renderSearchResultRow(item)}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
            />
          )
        ) : (
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyStateTitle}>Find Friends</Text>
            <Text style={styles.emptyStateSubtitle}>Search by name or email to get started</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
        <Text style={styles.subtitle}>See what your crew is eating</Text>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabNav}>
        {(['friends', 'pending', 'find'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabButtonText, activeTab === tab && styles.tabButtonTextActive]}>
              {tab === 'friends' && 'My Friends'}
              {tab === 'pending' && `Requests (${pendingRequests.length})`}
              {tab === 'find' && 'Find Friends'}
            </Text>
            {activeTab === tab && <View style={styles.tabIndicator} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      <View style={styles.tabContent}>
        {activeTab === 'friends' && renderMyFriendsTab()}
        {activeTab === 'pending' && renderRequestsTab()}
        {activeTab === 'find' && renderFindFriendsTab()}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.secondary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: fontWeight.regular,
  },
  tabNav: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  tabButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {},
  tabButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  tabButtonTextActive: {
    color: colors.primary,
    fontWeight: fontWeight.bold,
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: colors.primary,
  },
  tabContent: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendRowContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  friendDetails: {
    flex: 1,
  },
  friendName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  friendEmail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  viewLikesText: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.md,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginLeft: spacing.md,
  },
  acceptBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  acceptBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  declineBtn: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  declineBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  addBtn: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginLeft: spacing.md,
  },
  addBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  addBtnSent: {
    backgroundColor: colors.background,
    borderColor: colors.border,
  },
  addBtnTextSent: {
    color: colors.textSecondary,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  emptyStateTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  emptyStateSubtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  switchTabButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  switchTabButtonText: {
    color: colors.white,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  findFriendsContainer: {
    flex: 1,
  },
  searchBarWrapper: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchIcon: {
    fontSize: fontSize.lg,
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  clearIcon: {
    fontSize: fontSize.lg,
    color: colors.textLight,
    marginLeft: spacing.sm,
  },
  searchButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 70,
  },
  searchButtonText: {
    color: colors.white,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
});
