/**
 * Create Outing Screen
 * Plan an outing for a group by selecting a restaurant and time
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
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { groupsService } from '../../services/groups';
import { restaurantService } from '../../services/restaurants';
import { Restaurant } from '../../types';

export default function CreateOutingScreen() {
  const router = useRouter();
  const { groupId } = useLocalSearchParams();
  const groupIdNum = Number(groupId);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [restaurantSearch, setRestaurantSearch] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [loadingRestaurants, setLoadingRestaurants] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showRestaurantSearch, setShowRestaurantSearch] = useState(false);

  useEffect(() => {
    searchRestaurants();
  }, [restaurantSearch]);

  const searchRestaurants = async () => {
    if (restaurantSearch.length < 2) {
      setRestaurants([]);
      return;
    }

    setLoadingRestaurants(true);
    try {
      const results = await restaurantService.getRestaurants({ search: restaurantSearch });
      setRestaurants(results);
    } catch (error) {
      console.error('Error searching restaurants:', error);
      Alert.alert('Error', 'Failed to search restaurants.');
    } finally {
      setLoadingRestaurants(false);
    }
  };

  const handleSelectRestaurant = (restaurant: Restaurant) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRestaurant(restaurant);
    setRestaurantSearch('');
    setRestaurants([]);
    setShowRestaurantSearch(false);
  };

  const handleDeselectRestaurant = () => {
    setSelectedRestaurant(null);
    setRestaurantSearch('');
    setShowRestaurantSearch(true);
  };

  const handleCreateOuting = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Please enter an outing title.');
      return;
    }

    if (!selectedRestaurant) {
      Alert.alert('Validation', 'Please select a restaurant.');
      return;
    }

    if (!dateTime.trim()) {
      Alert.alert('Validation', 'Please enter a date and time.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCreating(true);

    try {
      const newOuting = await groupsService.createOuting({
        group_id: groupIdNum,
        restaurant_id: selectedRestaurant.id,
        title: title.trim(),
        outing_date: dateTime.trim(),
        description: description.trim() || undefined,
      });

      Alert.alert('Success', 'Outing created!', [
        {
          text: 'OK',
          onPress: () => {
            router.replace(`/outings/${newOuting.id}`);
          },
        },
      ]);
    } catch (error) {
      console.error('Error creating outing:', error);
      Alert.alert('Error', 'Failed to create outing. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const handleBackPress = () => {
    router.back();
  };

  const renderRestaurantResult = (restaurant: Restaurant) => (
    <TouchableOpacity
      key={restaurant.id}
      style={styles.restaurantResult}
      onPress={() => handleSelectRestaurant(restaurant)}
      activeOpacity={0.7}
    >
      <View style={styles.restaurantResultContent}>
        <Text style={styles.restaurantResultName}>{restaurant.name}</Text>
        <View style={styles.restaurantResultMeta}>
          {restaurant.cuisine_types && restaurant.cuisine_types.length > 0 && (
            <Text style={styles.restaurantResultCuisine}>{restaurant.cuisine_types.join(', ')}</Text>
          )}
          {restaurant.average_rating && (
            <Text style={styles.restaurantResultRating}>★ {restaurant.average_rating}</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const isFormValid = title.trim() && selectedRestaurant && dateTime.trim();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} activeOpacity={0.7}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Plan an Outing</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Title Section */}
        <View style={styles.section}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Friday Dinner"
            placeholderTextColor={colors.textLight}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Restaurant Section */}
        <View style={styles.section}>
          <Text style={styles.label}>Pick a Restaurant</Text>

          {selectedRestaurant ? (
            <TouchableOpacity
              style={styles.selectedRestaurantCard}
              onPress={handleDeselectRestaurant}
              activeOpacity={0.7}
            >
              <View style={styles.selectedRestaurantContent}>
                <View style={styles.selectedRestaurantInfo}>
                  <Text style={styles.selectedRestaurantName}>
                    {selectedRestaurant.name}
                  </Text>
                  {selectedRestaurant.cuisine_types && selectedRestaurant.cuisine_types.length > 0 && (
                    <Text style={styles.selectedRestaurantCuisine}>
                      {selectedRestaurant.cuisine_types.join(', ')}
                    </Text>
                  )}
                </View>
                <Text style={styles.deselectText}>Tap to change</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="Search restaurants..."
                placeholderTextColor={colors.textLight}
                value={restaurantSearch}
                onChangeText={setRestaurantSearch}
                editable={!selectedRestaurant}
              />

              {loadingRestaurants ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={colors.primary} />
                </View>
              ) : restaurants.length > 0 ? (
                <View style={styles.restaurantsList}>
                  {restaurants.map((restaurant) => renderRestaurantResult(restaurant))}
                </View>
              ) : restaurantSearch.length >= 2 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No restaurants found</Text>
                </View>
              ) : null}
            </>
          )}
        </View>

        {/* Date & Time Section */}
        <View style={styles.section}>
          <Text style={styles.label}>Date & Time</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Friday 7pm"
            placeholderTextColor={colors.textLight}
            value={dateTime}
            onChangeText={setDateTime}
          />
        </View>

        {/* Description Section */}
        <View style={styles.section}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder="Any notes or details..."
            placeholderTextColor={colors.textLight}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>
      </ScrollView>

      {/* Create Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.createButton,
            !isFormValid && styles.createButtonDisabled,
          ]}
          onPress={handleCreateOuting}
          disabled={!isFormValid || creating}
          activeOpacity={0.8}
        >
          {creating ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.createButtonText}>Create Outing</Text>
          )}
        </TouchableOpacity>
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
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingVertical: spacing.lg,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  multilineInput: {
    textAlignVertical: 'top',
    height: 100,
  },
  selectedRestaurantCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  selectedRestaurantContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedRestaurantInfo: {
    flex: 1,
  },
  selectedRestaurantName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  selectedRestaurantCuisine: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  deselectText: {
    fontSize: fontSize.xs,
    color: colors.textLight,
    marginLeft: spacing.md,
  },
  loadingContainer: {
    paddingVertical: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  restaurantsList: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginTop: spacing.lg,
  },
  restaurantResult: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  restaurantResultContent: {
    flex: 1,
  },
  restaurantResultName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  restaurantResultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  restaurantResultCuisine: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginRight: spacing.md,
  },
  restaurantResultRating: {
    fontSize: fontSize.sm,
    color: colors.accent,
    fontWeight: fontWeight.semibold,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  createButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createButtonDisabled: {
    backgroundColor: colors.textLight,
    opacity: 0.5,
  },
  createButtonText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
});
