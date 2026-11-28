import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import Button from '../../components/ui/Button';
import { searchRestaurants } from '../../services/restaurants';
import { createTasteCard } from '../../services/social';
import { Restaurant } from '../../types/restaurant';
import { TasteCardCreatePayload } from '../../types/social';
import { SearchIcon, StarIcon, StarOutlineIcon } from '../../components/ui/Icons';

export default function CreateTasteCardScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Restaurant[]>([]);
  const [searching, setSearching] = useState(false);

  const [verdict, setVerdict] = useState('');
  const [rating, setRating] = useState(0);
  const [wouldGoBack, setWouldGoBack] = useState(true);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Search restaurants
  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);

      if (query.trim().length < 2) {
        setSearchResults([]);
        return;
      }

      try {
        setSearching(true);
        const results = await searchRestaurants(query, { limit: 10 });
        setSearchResults(Array.isArray(results) ? results : results.results || []);
      } catch (error) {
        console.error('Error searching restaurants:', error);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    },
    []
  );

  const handleSelectRestaurant = (restaurant: Restaurant) => {
    setSelectedRestaurant(restaurant);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSubmit = async () => {
    // Validation
    if (!selectedRestaurant) {
      Alert.alert('Error', 'Please select a restaurant');
      return;
    }
    if (!verdict.trim()) {
      Alert.alert('Error', 'Please enter a verdict');
      return;
    }
    if (verdict.length > 200) {
      Alert.alert('Error', 'Verdict must be 200 characters or less');
      return;
    }
    if (rating === 0) {
      Alert.alert('Error', 'Please select a rating');
      return;
    }

    try {
      setSubmitting(true);

      const payload: TasteCardCreatePayload = {
        restaurant_id: selectedRestaurant.id,
        verdict: verdict.trim(),
        rating,
        would_go_back: wouldGoBack,
        body: body.trim() || undefined,
      };

      await createTasteCard(payload);

      // Success - navigate back
      Alert.alert('Success', 'Your taste card has been shared!', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error('Error creating taste card:', error);
      Alert.alert('Error', 'Failed to create taste card. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (selectedRating: number) => {
    return (
      <View style={dynamicStyles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => setRating(star)}
            style={dynamicStyles.starButton}
          >
            {star <= selectedRating ? (
              <StarIcon size={32} color={colors.primary} />
            ) : (
              <StarOutlineIcon size={32} color={colors.border} />
            )}
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const dynamicStyles = createStyles(colors);

  return (
    <SafeAreaView style={dynamicStyles.container}>
      <ScrollView
        contentContainerStyle={dynamicStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Restaurant Selection */}
        <View style={dynamicStyles.section}>
          <Text style={dynamicStyles.sectionLabel}>Select Restaurant</Text>

          {selectedRestaurant ? (
            <View style={[dynamicStyles.selectedRestaurant, Shadows.sm]}>
              <View style={dynamicStyles.selectedContent}>
                <Text style={dynamicStyles.selectedName} numberOfLines={2}>
                  {selectedRestaurant.name}
                </Text>
                {selectedRestaurant.cuisine_type && (
                  <Text style={dynamicStyles.selectedCuisine}>
                    {selectedRestaurant.cuisine_type}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => setSelectedRestaurant(null)}
                disabled={submitting}
              >
                <Text style={dynamicStyles.changeIcon}>↻</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={[dynamicStyles.searchInput, Shadows.sm]}>
                <SearchIcon size={16} color={colors.textTertiary} />
                <TextInput
                  style={dynamicStyles.input}
                  placeholder="Search restaurants..."
                  placeholderTextColor={colors.textTertiary}
                  value={searchQuery}
                  onChangeText={handleSearch}
                  editable={!submitting}
                />
              </View>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <View style={dynamicStyles.searchResultsList}>
                  {searchResults.map((restaurant) => (
                    <TouchableOpacity
                      key={restaurant.id}
                      style={dynamicStyles.searchResultItem}
                      onPress={() => handleSelectRestaurant(restaurant)}
                    >
                      <View style={dynamicStyles.resultContent}>
                        <Text style={dynamicStyles.resultName} numberOfLines={1}>
                          {restaurant.name}
                        </Text>
                        {restaurant.cuisine_type && (
                          <Text style={dynamicStyles.resultCuisine} numberOfLines={1}>
                            {restaurant.cuisine_type}
                          </Text>
                        )}
                      </View>
                      <Text style={dynamicStyles.resultArrow}>›</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {searching && (
                <View style={dynamicStyles.loadingContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                </View>
              )}

              {searchQuery.trim().length > 0 &&
                !searching &&
                searchResults.length === 0 && (
                  <Text style={dynamicStyles.noResults}>
                    No restaurants found
                  </Text>
                )}
            </>
          )}
        </View>

        {selectedRestaurant && (
          <>
            {/* Verdict Input */}
            <View style={dynamicStyles.section}>
              <Text style={dynamicStyles.sectionLabel}>
                Your Verdict ({verdict.length}/200)
              </Text>
              <Text style={dynamicStyles.sectionHint}>
                Short description (1-3 words, max 200 characters)
              </Text>
              <TextInput
                style={[dynamicStyles.verdictInput, Shadows.sm]}
                placeholder="e.g., Life-changing biryani"
                placeholderTextColor={colors.textTertiary}
                value={verdict}
                onChangeText={setVerdict}
                maxLength={200}
                editable={!submitting}
              />
            </View>

            {/* Rating */}
            <View style={dynamicStyles.section}>
              <Text style={dynamicStyles.sectionLabel}>Rating</Text>
              {renderStars(rating)}
              {rating > 0 && (
                <Text style={dynamicStyles.ratingValue}>
                  {rating === 1 ? 'Poor' : rating === 2 ? 'Fair' : rating === 3 ? 'Good' : rating === 4 ? 'Very Good' : 'Excellent'}
                </Text>
              )}
            </View>

            {/* Would Go Back */}
            <View style={dynamicStyles.section}>
              <Text style={dynamicStyles.sectionLabel}>Would You Go Back?</Text>
              <View style={dynamicStyles.toggleButtons}>
                <TouchableOpacity
                  style={[
                    dynamicStyles.toggleButton,
                    wouldGoBack && dynamicStyles.toggleButtonActive,
                    Shadows.sm,
                  ]}
                  onPress={() => setWouldGoBack(true)}
                  disabled={submitting}
                >
                  <Text style={dynamicStyles.toggleIcon}>👍</Text>
                  <Text
                    style={[
                      dynamicStyles.toggleText,
                      wouldGoBack && dynamicStyles.toggleTextActive,
                    ]}
                  >
                    Yes
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    dynamicStyles.toggleButton,
                    !wouldGoBack && dynamicStyles.toggleButtonActive,
                    Shadows.sm,
                  ]}
                  onPress={() => setWouldGoBack(false)}
                  disabled={submitting}
                >
                  <Text style={dynamicStyles.toggleIcon}>👎</Text>
                  <Text
                    style={[
                      dynamicStyles.toggleText,
                      !wouldGoBack && dynamicStyles.toggleTextActive,
                    ]}
                  >
                    No
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Body Text (Optional) */}
            <View style={dynamicStyles.section}>
              <Text style={dynamicStyles.sectionLabel}>Longer Review (Optional)</Text>
              <TextInput
                style={[dynamicStyles.bodyInput, Shadows.sm]}
                placeholder="Tell us more about your experience..."
                placeholderTextColor={colors.textTertiary}
                value={body}
                onChangeText={setBody}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                editable={!submitting}
              />
            </View>
          </>
        )}

        {/* Submit Button */}
        {selectedRestaurant && (
          <View style={dynamicStyles.actionSection}>
            <Button
              variant="primary"
              size="lg"
              onPress={handleSubmit}
              loading={submitting}
              disabled={!verdict.trim() || rating === 0 || submitting}
            >
              Share Taste Card
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onPress={() => router.back()}
              disabled={submitting}
            >
              Cancel
            </Button>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },

  section: {
    marginBottom: Spacing.xl,
  },

  sectionLabel: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    color: colors.text,
    marginBottom: Spacing.sm,
  },

  sectionHint: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textTertiary,
    marginBottom: Spacing.sm,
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

  input: {
    flex: 1,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    marginLeft: Spacing.sm,
  },

  searchResultsList: {
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },

  searchResultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  resultContent: {
    flex: 1,
  },

  resultName: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.medium,
    color: colors.text,
    marginBottom: 2,
  },

  resultCuisine: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },

  resultArrow: {
    fontSize: 18,
    color: colors.primary,
    marginLeft: Spacing.md,
  },

  loadingContainer: {
    paddingVertical: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },

  noResults: {
    textAlign: 'center',
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },

  selectedRestaurant: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: colors.primary,
  },

  selectedContent: {
    flex: 1,
  },

  selectedName: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    color: colors.text,
    marginBottom: 2,
  },

  selectedCuisine: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },

  changeIcon: {
    fontSize: 18,
    color: colors.primary,
    marginLeft: Spacing.md,
  },

  verdictInput: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },

  starsContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },

  starButton: {
    padding: Spacing.sm,
  },

  ratingValue: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.medium,
    color: colors.primary,
    marginTop: Spacing.sm,
  },

  toggleButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
  },

  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  toggleButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  toggleIcon: {
    fontSize: 20,
  },

  toggleText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.semiBold,
    color: colors.text,
  },

  toggleTextActive: {
    color: colors.surface,
  },

  bodyInput: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.border,
  },

  actionSection: {
    gap: Spacing.sm,
    marginTop: Spacing.xl,
  },
});

const dynamicStyles = createStyles({} as any);
