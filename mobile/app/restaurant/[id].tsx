import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  ImageBackground,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { getRestaurantById } from '../../services/restaurants';
import { Restaurant } from '../../types/restaurant';
import HalalBadge from '../../components/restaurant/HalalBadge';
import {
  HeartIcon,
  HeartFilledIcon,
  MapPinIcon,
  GroupIcon,
  StarIcon,
} from '../../components/ui/Icons';

export default function RestaurantDetailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    fetchRestaurantDetails();
  }, [id]);

  const fetchRestaurantDetails = async () => {
    if (!id || Array.isArray(id)) return;

    try {
      setLoading(true);
      const data = await getRestaurantById(id);
      setRestaurant(data);
      setLiked(data.is_liked || false);
    } catch (error: any) {
      if (error?.response?.status !== 404) {
        console.error('Error fetching restaurant details:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCallPress = async () => {
    if (!restaurant?.phone) return;
    try {
      await Linking.openURL(`tel:${restaurant.phone}`);
    } catch (error) {
      console.error('Error calling restaurant:', error);
    }
  };

  const handleWebsitePress = async () => {
    if (!restaurant?.website) return;
    try {
      const url = restaurant.website.startsWith('http')
        ? restaurant.website
        : `https://${restaurant.website}`;
      await Linking.openURL(url);
    } catch (error) {
      console.error('Error opening website:', error);
    }
  };

  const handleDirectionsPress = async () => {
    if (!restaurant?.latitude || !restaurant?.longitude) return;
    try {
      const url = `https://maps.google.com/?q=${restaurant.latitude},${restaurant.longitude}`;
      await Linking.openURL(url);
    } catch (error) {
      console.error('Error opening directions:', error);
    }
  };

  const handleLikePress = () => {
    setLiked(!liked);
    // TODO: Call toggleLike service
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!restaurant) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.errorContainer}>
          <View style={[styles.errorIcon, { borderColor: colors.primary }]}>
            <Text style={{ fontSize: 24, color: colors.primary }}>!</Text>
          </View>
          <Text style={[styles.errorTitle, { color: colors.text }]}>Restaurant not found</Text>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.primary }]}
            onPress={() => router.back()}
          >
            <Text style={[styles.backButtonText, { color: colors.surface }]}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const priceDisplay = restaurant.price_range ? ''.padEnd(restaurant.price_range.length, '$') : '$';

  // Get today's day name (lowercase)
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const today = dayNames[new Date().getDay()];
  const todayHours = restaurant.hours?.[today as keyof typeof restaurant.hours];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.heroContainer}>
          {restaurant.photo_url ? (
            <ImageBackground
              source={{ uri: restaurant.photo_url }}
              style={styles.heroImage}
              imageStyle={{ borderBottomLeftRadius: BorderRadius.lg, borderBottomRightRadius: BorderRadius.lg }}
            >
              <LinearGradient
                colors={[
                  'rgba(0, 0, 0, 0.1)',
                  'rgba(0, 0, 0, 0.3)',
                ]}
                style={styles.heroOverlay}
              />
            </ImageBackground>
          ) : (
            <LinearGradient
              colors={[colors.primaryLight, colors.primary]}
              style={styles.heroImage}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          )}

          {/* Back Button */}
          <TouchableOpacity
            style={[styles.backButtonOverlay, { backgroundColor: 'rgba(255, 255, 255, 0.9)' }]}
            onPress={() => router.back()}
          >
            <Text style={[styles.backButtonIcon, { color: colors.text }]}>←</Text>
          </TouchableOpacity>

          {/* Halal Badge - Overlay on Hero */}
          <View style={styles.heroBadgeContainer}>
            <HalalBadge type={restaurant.halal_type} size="large" />
          </View>

          {/* Like Button - Floating */}
          <TouchableOpacity
            style={[styles.likeButtonFloating, Shadows.lg, { backgroundColor: colors.surface }]}
            onPress={handleLikePress}
          >
            {liked ? (
              <HeartFilledIcon color={colors.primary} size={24} />
            ) : (
              <HeartIcon color={colors.primary} size={24} />
            )}
          </TouchableOpacity>
        </View>

        {/* Content Section */}
        <View style={styles.contentContainer}>
          {/* Restaurant Name */}
          <Text style={[styles.restaurantName, { color: colors.text }]}>{restaurant.name}</Text>

          {/* Info Row: Cuisine • Price • Rating */}
          <View style={styles.infoRow}>
            {restaurant.cuisine_type && (
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>{restaurant.cuisine_type}</Text>
            )}
            {restaurant.cuisine_type && (
              <Text style={[styles.infoDot, { color: colors.textTertiary }]}> • </Text>
            )}
            {restaurant.price_range && (
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>{priceDisplay}</Text>
            )}
            {(restaurant.cuisine_type || restaurant.price_range) && restaurant.rating && (
              <Text style={[styles.infoDot, { color: colors.textTertiary }]}> • </Text>
            )}
            {restaurant.rating && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <StarIcon color={colors.primary} size={14} />
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  {restaurant.rating.toFixed(1)}
                </Text>
              </View>
            )}
          </View>

          {/* Description */}
          {restaurant.description && (
            <View style={styles.section}>
              <Text style={[styles.description, { color: colors.text }]}>
                {restaurant.description}
              </Text>
            </View>
          )}

          {/* Hours Section */}
          {restaurant.hours && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Hours</Text>
              {todayHours && !todayHours.closed ? (
                <View style={[styles.hoursContainer, { backgroundColor: colors.surface }]}>
                  <View style={styles.hoursRow}>
                    <Text style={[styles.dayLabel, { color: colors.text }]}>Today</Text>
                    <Text style={[styles.hoursText, { color: colors.textSecondary }]}>
                      {todayHours.open} - {todayHours.close}
                    </Text>
                    <View style={[styles.openBadge, { backgroundColor: colors.success }]}>
                      <Text style={[styles.openText, { color: colors.surface }]}>Open</Text>
                    </View>
                  </View>
                </View>
              ) : (
                <View style={[styles.closedContainer, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.closedText, { color: colors.textSecondary }]}>Closed Today</Text>
                </View>
              )}
            </View>
          )}

          {/* Location Section */}
          {restaurant.address && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Location</Text>
              <View style={[styles.locationBox, { backgroundColor: colors.surface }]}>
                <View style={{ marginRight: Spacing.md }}>
                  <MapPinIcon color={colors.primary} size={16} />
                </View>
                <View style={styles.locationContent}>
                  <Text style={[styles.locationAddress, { color: colors.text }]}>
                    {restaurant.address}
                  </Text>
                  {restaurant.neighborhood && (
                    <Text style={[styles.locationNeighborhood, { color: colors.textSecondary }]}>
                      {restaurant.neighborhood}
                    </Text>
                  )}
                </View>
              </View>
              <TouchableOpacity
                style={[styles.directionsButton, { backgroundColor: colors.primary }]}
                onPress={handleDirectionsPress}
              >
                <View style={{ width: 20, height: 20, borderWidth: 2, borderColor: colors.surface, borderRadius: 4, justifyContent: 'center', alignItems: 'center', marginRight: Spacing.sm }}>
                  <Text style={{ fontSize: 12, color: colors.surface }}>🗺</Text>
                </View>
                <Text style={[styles.directionsButtonText, { color: colors.surface }]}>Get Directions</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Contact Section */}
          <View style={styles.contactSection}>
            {restaurant.phone && (
              <TouchableOpacity
                style={[styles.contactButton, Shadows.sm, { backgroundColor: colors.surface }]}
                onPress={handleCallPress}
              >
                <View style={{ width: 20, height: 20, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 4, justifyContent: 'center', alignItems: 'center', marginRight: Spacing.md }}>
                  <Text style={{ fontSize: 10, color: colors.primary }}>☎</Text>
                </View>
                <Text style={[styles.contactText, { color: colors.text }]}>{restaurant.phone}</Text>
              </TouchableOpacity>
            )}
            {restaurant.website && (
              <TouchableOpacity
                style={[styles.contactButton, Shadows.sm, { backgroundColor: colors.surface }]}
                onPress={handleWebsitePress}
              >
                <View style={{ width: 20, height: 20, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 4, justifyContent: 'center', alignItems: 'center', marginRight: Spacing.md }}>
                  <Text style={{ fontSize: 10, color: colors.primary }}>◎</Text>
                </View>
                <Text style={[styles.contactText, { color: colors.text }]} numberOfLines={1}>
                  {restaurant.website}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Tags Section */}
          {restaurant.tags && restaurant.tags.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Tags</Text>
              <View style={styles.tagsContainer}>
                {restaurant.tags.map((tag, index) => (
                  <View key={index} style={[styles.tag, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.tagText, { color: colors.primary }]}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Friends Section (Placeholder) */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Friends</Text>
            <View style={[styles.friendsPlaceholder, { backgroundColor: colors.surface }]}>
              <View style={{ marginBottom: Spacing.md }}>
                <GroupIcon color={colors.primary} size={32} />
              </View>
              <Text style={[styles.friendsText, { color: colors.textSecondary }]}>Be the first to like this!</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  heroContainer: {
    position: 'relative',
    height: 300,
    marginBottom: Spacing.lg,
  },

  heroImage: {
    flex: 1,
  },

  heroOverlay: {
    flex: 1,
  },

  backButtonOverlay: {
    position: 'absolute',
    top: Spacing.lg,
    left: Spacing.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.md,
  },

  backButtonIcon: {
    fontSize: 24,
  },

  heroBadgeContainer: {
    position: 'absolute',
    top: Spacing.lg,
    right: Spacing.lg,
  },

  likeButtonFloating: {
    position: 'absolute',
    bottom: -24,
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },

  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg + 24, // Account for floating like button
  },

  restaurantName: {
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.md,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    flexWrap: 'wrap',
    gap: 4,
  },

  infoText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },

  infoDot: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },

  section: {
    marginBottom: Spacing.xl,
  },

  sectionTitle: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.md,
  },

  description: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    lineHeight: 22,
  },

  hoursContainer: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },

  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  dayLabel: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
  },

  hoursText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    flex: 1,
    marginLeft: Spacing.md,
  },

  openBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },

  openText: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
  },

  closedContainer: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },

  closedText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },

  locationBox: {
    flexDirection: 'row',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },

  locationContent: {
    flex: 1,
  },

  locationAddress: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    marginBottom: Spacing.xs,
  },

  locationNeighborhood: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
  },

  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    justifyContent: 'center',
  },

  directionsButtonText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },

  contactSection: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },

  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },

  contactText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    flex: 1,
  },

  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },

  tag: {
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },

  tagText: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.semiBold,
  },

  friendsPlaceholder: {
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    padding: Spacing.xl,
  },

  friendsText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },

  errorIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },

  errorTitle: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.lg,
  },

  backButton: {
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },

  backButtonText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
});
