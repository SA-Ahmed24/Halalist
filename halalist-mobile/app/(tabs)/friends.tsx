/**
 * Friends Screen
 * Manage friends, send requests, view friends' liked restaurants
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../utils/colors';
import { friendsService } from '../../services/friends';
import { Friendship, User } from '../../types';

export default function FriendsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'friends' | 'pending' | 'search'>('friends');

  useEffect(() => {
    loadFriends();
    loadPendingRequests();
  }, []);

  const loadFriends = async () => {
    try {
      const data = await friendsService.getFriends();
      // Ensure data is an array
      if (Array.isArray(data)) {
        setFriends(data);
      } else {
        console.error('Invalid friends data format:', data);
        setFriends([]);
      }
    } catch (error: any) {
      console.error('Error loading friends:', error);
      setFriends([]);
    }
  };

  const loadPendingRequests = async () => {
    try {
      const data = await friendsService.getPendingRequests();
      // Ensure data is an array
      if (Array.isArray(data)) {
        setPendingRequests(data);
      } else {
        console.error('Invalid pending requests data format:', data);
        setPendingRequests([]);
      }
    } catch (error: any) {
      console.error('Error loading pending requests:', error);
      setPendingRequests([]);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setActiveTab('friends');
      return;
    }

    setSearching(true);
    setActiveTab('search');
    try {
      const response = await friendsService.searchFriends(searchQuery.trim());
      console.log('Search response:', response);
      console.log('Search query:', searchQuery.trim());
      console.log('Total found:', response.total_found);
      console.log('Excluded:', response.excluded_count);
      console.log('Returned:', response.returned_count);
      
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
      Alert.alert('Success', `Friend request sent to ${user.full_name || user.email}!`);
      setSearchQuery('');
      setSearchResults([]);
      setActiveTab('friends');
      loadPendingRequests();
    } catch (error: any) {
      console.error('Error sending friend request:', error);
      const message = error.response?.data?.error || 'Failed to send friend request.';
      Alert.alert('Error', message);
    }
  };

  const handleAcceptRequest = async (friendship: Friendship) => {
    try {
      await friendsService.acceptFriendRequest(friendship.id);
      Alert.alert('Success', 'Friend request accepted!');
      loadFriends();
      loadPendingRequests();
    } catch (error: any) {
      console.error('Error accepting friend request:', error);
      Alert.alert('Error', 'Failed to accept friend request.');
    }
  };

  const handleViewFriendRestaurants = async (friend: User) => {
    try {
      const data = await friendsService.getFriendLikedRestaurants(friend.id);
      // Navigate to a screen showing friend's liked restaurants
      // For now, we'll show an alert with the count
      Alert.alert(
        `${friend.full_name || friend.email}'s Liked Restaurants`,
        `${data.total_likes} restaurant${data.total_likes !== 1 ? 's' : ''} liked`,
        [
          { text: 'OK' },
          {
            text: 'View All',
            onPress: () => {
              // TODO: Navigate to friend's liked restaurants screen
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

  const renderFriendItem = (friendship: Friendship) => {
    // other_user is provided by the serializer
    const friend = (friendship as any).other_user || 
                   (friendship.from_user && typeof friendship.from_user === 'object' 
                     ? (friendship.from_user.id !== undefined ? friendship.to_user : friendship.from_user)
                     : null);
    if (!friend || typeof friend !== 'object') return null;

    return (
      <TouchableOpacity
        style={styles.friendItem}
        onPress={() => handleViewFriendRestaurants(friend)}
        activeOpacity={0.7}
      >
        <View style={styles.friendAvatar}>
          <Text style={styles.friendAvatarText}>
            {(friend.first_name?.[0] || friend.email[0]).toUpperCase()}
          </Text>
        </View>
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>
            {friend.full_name || friend.email}
          </Text>
          <Text style={styles.friendEmail}>{friend.email}</Text>
        </View>
        <Text style={styles.friendArrow}>→</Text>
      </TouchableOpacity>
    );
  };

  const renderPendingRequest = (friendship: Friendship) => {
    const fromUser = friendship.from_user;
    if (!fromUser) return null;

    return (
      <View style={styles.pendingItem}>
        <View style={styles.friendAvatar}>
          <Text style={styles.friendAvatarText}>
            {(fromUser.first_name?.[0] || fromUser.email[0]).toUpperCase()}
          </Text>
        </View>
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>
            {fromUser.full_name || fromUser.email}
          </Text>
          <Text style={styles.friendEmail}>{fromUser.email}</Text>
        </View>
        <TouchableOpacity
          style={styles.acceptButton}
          onPress={() => handleAcceptRequest(friendship)}
        >
          <Text style={styles.acceptButtonText}>Accept</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderSearchResult = (user: User) => {
    return (
      <View style={styles.searchItem}>
        <View style={styles.friendAvatar}>
          <Text style={styles.friendAvatarText}>
            {(user.first_name?.[0] || user.email[0]).toUpperCase()}
          </Text>
        </View>
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>
            {user.full_name || user.email}
          </Text>
          <Text style={styles.friendEmail}>{user.email}</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => handleSendRequest(user)}
        >
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by email or name..."
          placeholderTextColor={colors.textLight}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearch}
        >
          {searching ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.searchButtonText}>🔍</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'friends' && styles.tabActive]}
          onPress={() => setActiveTab('friends')}
        >
          <Text style={[styles.tabText, activeTab === 'friends' && styles.tabTextActive]}>
            Friends ({friends.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'pending' && styles.tabActive]}
          onPress={() => setActiveTab('pending')}
        >
          <Text style={[styles.tabText, activeTab === 'pending' && styles.tabTextActive]}>
            Pending ({pendingRequests.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'friends' && (
          <>
            {!friends || friends.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No friends yet</Text>
                <Text style={styles.emptySubtext}>
                  Search for users to add as friends
                </Text>
              </View>
            ) : (
              friends.map(friendship => (
                <View key={friendship.id}>
                  {renderFriendItem(friendship)}
                </View>
              ))
            )}
          </>
        )}

        {activeTab === 'pending' && (
          <>
            {!pendingRequests || pendingRequests.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No pending requests</Text>
              </View>
            ) : (
              pendingRequests.map(friendship => (
                <View key={friendship.id}>
                  {renderPendingRequest(friendship)}
                </View>
              ))
            )}
          </>
        )}

        {activeTab === 'search' && (
          <>
            {searchResults.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No users found</Text>
                <Text style={styles.emptySubtext}>
                  Try a different search query
                </Text>
              </View>
            ) : (
              searchResults.map(user => (
                <View key={user.id}>
                  {renderSearchResult(user)}
                </View>
              ))
            )}
          </>
        )}

        {/* Share Invite Link Button */}
        <TouchableOpacity
          style={styles.shareButton}
          onPress={() => {
            Alert.alert(
              'Share Invite Link',
              'Invite link feature coming soon! For now, tell your friends to search for you by email.',
              [{ text: 'OK' }]
            );
          }}
        >
          <Text style={styles.shareButtonText}>📤 Share Invite Link</Text>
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
  header: {
    backgroundColor: colors.white,
    padding: 16,
    paddingTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInput: {
    flex: 1,
    height: 48,
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchButton: {
    width: 48,
    height: 48,
    backgroundColor: colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  searchButtonText: {
    fontSize: 20,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  friendItem: {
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
  pendingItem: {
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
  searchItem: {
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
  friendAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  friendAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.white,
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  friendEmail: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  friendArrow: {
    fontSize: 20,
    color: colors.textSecondary,
    marginLeft: 8,
  },
  acceptButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 8,
  },
  acceptButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.white,
  },
  addButton: {
    backgroundColor: colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 8,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },
  emptyContainer: {
    padding: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  shareButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 32,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
  },
});
