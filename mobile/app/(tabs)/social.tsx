import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { fetchTasteCardFeed, fetchActiveCravings, toggleTasteCardLike } from '../../services/social';
import { TasteCard as TasteCardType, Craving } from '../../types/social';
import TasteCard from '../../components/social/TasteCard';
import CravingBubble from '../../components/social/CravingBubble';
import CravingSuggestSheet from '../../components/social/CravingSuggestSheet';
import { suggestRestaurantForCraving } from '../../services/social';
import { PlusIcon, GroupIcon, HeartIcon, ChatIcon, ShareIcon } from '../../components/ui/Icons';

export default function SocialScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [tasteCards, setTasteCards] = useState<TasteCardType[]>([]);
  const [cravings, setCravings] = useState<Craving[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [suggestingCravingId, setSuggestingCravingId] = useState<string | null>(null);
  const [suggestLoading, setSuggestLoading] = useState(false);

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
    setPage(1);
    try {
      await Promise.all([loadTasteCards(1), loadCravings()]);
    } catch (error) {
      console.error('Error loading social feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTasteCards = async (pageNum: number = page) => {
    try {
      const response = await fetchTasteCardFeed(pageNum, 10);
      const items = Array.isArray(response) ? response : response.results || [];
      if (pageNum === 1) {
        setTasteCards(items);
      } else {
        setTasteCards((prev) => [...prev, ...items]);
      }
      setHasMore(Array.isArray(response) ? false : !!response.next);
      setPage(pageNum);
    } catch (error) {
      console.error('Error loading taste cards:', error);
    }
  };

  const loadCravings = async () => {
    try {
      const data = await fetchActiveCravings();
      setCravings(data);
    } catch (error) {
      console.error('Error loading cravings:', error);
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

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      loadTasteCards(page + 1);
    }
  };

  const handleLikeCard = (cardId: string) => async () => {
    try {
      await toggleTasteCardLike(cardId);
      // Update local state
      setTasteCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? { ...card, is_liked: !card.is_liked, like_count: card.is_liked ? card.like_count - 1 : card.like_count + 1 }
            : card
        )
      );
    } catch (error) {
      console.error('Error liking card:', error);
    }
  };

  const handleSuggestRestaurant = async (restaurantId: string, note?: string) => {
    if (!suggestingCravingId) return;

    try {
      setSuggestLoading(true);
      await suggestRestaurantForCraving(suggestingCravingId, {
        restaurant_id: restaurantId,
        note,
      });
      setSuggestingCravingId(null);
      // Optionally reload cravings
      await loadCravings();
    } catch (error) {
      console.error('Error suggesting restaurant:', error);
    } finally {
      setSuggestLoading(false);
    }
  };

  const renderCravingsBar = () => {
    if (cravings.length === 0) {
      return null;
    }

    return (
      <View style={styles.cravingsSection}>
        <Text style={styles.cravingsTitle}>What Friends Crave</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          data={cravings}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CravingBubble
              craving={item}
              onSuggestPress={() => setSuggestingCravingId(item.id)}
            />
          )}
          contentContainerStyle={styles.cravingsList}
        />
      </View>
    );
  };

  const renderCreateCravingButton = () => {
    return (
      <LinearGradient
        colors={[colors.gradient1, colors.gradient2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.createCravingButtonGradient, Shadows.md]}
      >
        <TouchableOpacity
          style={styles.createCravingButton}
          onPress={() => router.push('/social/create-taste-card')}
        >
          <PlusIcon size={20} color={colors.textInverse} strokeWidth={2.5} />
          <Text style={[styles.createCravingText, { color: colors.textInverse }]}>Post</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  };

  const renderHeader = () => (
    <>
      <View style={styles.boldHeader}>
        <Text style={[styles.boldTitle, { color: colors.text }]}>Social</Text>
      </View>
      {renderCravingsBar()}
      {renderCreateCravingButton()}
      {tasteCards.length === 0 && !loading && (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIconContainer, { backgroundColor: colors.glowPrimary }]}>
            <GroupIcon size={48} color={colors.primary} strokeWidth={1.5} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Taste Cards Yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Add friends to see their taste cards!
          </Text>
          <TouchableOpacity
            style={[styles.friendsButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/social/friends')}
          >
            <Text style={[styles.friendsButtonText, { color: colors.textInverse }]}>Find Friends</Text>
          </TouchableOpacity>
        </View>
      )}
    </>
  );

  const renderFooter = () => {
    if (!hasMore) return null;
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={tasteCards}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TasteCard
            tasteCard={item}
            onPress={() => router.push(`/restaurant/${item.restaurant_id}`)}
            onLikePress={handleLikeCard(item.id)}
          />
        )}
        ListHeaderComponent={renderHeader()}
        ListFooterComponent={renderFooter()}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Craving Suggest Sheet */}
      <CravingSuggestSheet
        visible={suggestingCravingId !== null}
        onClose={() => setSuggestingCravingId(null)}
        onSubmit={handleSuggestRestaurant}
        loading={suggestLoading}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  feedContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 80,
  },

  boldHeader: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },

  boldTitle: {
    fontSize: 36,
    fontFamily: Fonts.outfit.bold,
    letterSpacing: -0.5,
  },

  cravingsSection: {
    marginBottom: Spacing.xl,
  },

  cravingsTitle: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.md,
    marginLeft: Spacing.sm,
  },

  cravingsList: {
    paddingRight: Spacing.lg,
  },

  createCravingButtonGradient: {
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.xl,
    alignSelf: 'center',
  },

  createCravingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },

  createCravingText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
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
    marginBottom: Spacing.lg,
  },

  friendsButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },

  friendsButtonText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
  },

  footer: {
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
