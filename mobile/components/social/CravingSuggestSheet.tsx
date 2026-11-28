import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { Restaurant } from '../../types/restaurant';
import Button from '../ui/Button';
import { searchRestaurants } from '../../services/restaurants';
import { SearchIcon } from '../ui/Icons';

interface CravingSuggestSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (restaurantId: string, note?: string) => Promise<void>;
  loading?: boolean;
}

const CravingSuggestSheet: React.FC<CravingSuggestSheetProps> = ({
  visible,
  onClose,
  onSubmit,
  loading = false,
}) => {
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [note, setNote] = useState('');
  const [searchResults, setSearchResults] = useState<Restaurant[]>([]);
  const [searching, setSearching] = useState(false);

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
        setSearchResults(results.results || []);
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
    if (!selectedRestaurant) return;

    try {
      await onSubmit(selectedRestaurant.id, note.trim() || undefined);
      // Reset form
      setSelectedRestaurant(null);
      setNote('');
      setSearchQuery('');
    } catch (error) {
      console.error('Error submitting suggestion:', error);
    }
  };

  const handleClose = () => {
    // Reset form
    setSelectedRestaurant(null);
    setNote('');
    setSearchQuery('');
    setSearchResults([]);
    onClose();
  };

  const dynamicStyles = createStyles(colors);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={dynamicStyles.overlay}>
        <View style={[dynamicStyles.sheet, Shadows.lg]}>
          {/* Header */}
          <View style={dynamicStyles.header}>
            <Text style={dynamicStyles.title}>Suggest a Restaurant</Text>
            <TouchableOpacity onPress={handleClose} disabled={loading}>
              <Text style={dynamicStyles.closeIcon}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={dynamicStyles.searchContainer}>
            <Text style={dynamicStyles.label}>Find a Restaurant</Text>
            <View style={[dynamicStyles.searchInput, Shadows.sm]}>
              <SearchIcon size={16} color={colors.textTertiary} />
              <TextInput
                style={dynamicStyles.input}
                placeholder="Search restaurants..."
                placeholderTextColor={colors.textTertiary}
                value={searchQuery}
                onChangeText={handleSearch}
                editable={!loading && !selectedRestaurant}
              />
            </View>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <FlatList
                data={searchResults}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={dynamicStyles.searchResultItem}
                    onPress={() => handleSelectRestaurant(item)}
                  >
                    <View style={dynamicStyles.resultContent}>
                      <Text style={dynamicStyles.resultName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.cuisine_type && (
                        <Text style={dynamicStyles.resultCuisine} numberOfLines={1}>
                          {item.cuisine_type}
                        </Text>
                      )}
                    </View>
                    <Text style={dynamicStyles.resultArrow}>›</Text>
                  </TouchableOpacity>
                )}
                scrollEnabled={false}
                style={dynamicStyles.searchResultsList}
              />
            )}

            {searching && (
              <View style={dynamicStyles.loadingContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            )}
          </View>

          {/* Selected Restaurant Display */}
          {selectedRestaurant && (
            <View style={dynamicStyles.selectedSection}>
              <Text style={dynamicStyles.label}>Selected</Text>
              <View style={[dynamicStyles.selectedCard, Shadows.sm]}>
                <View style={dynamicStyles.selectedContent}>
                  <Text style={dynamicStyles.selectedName}>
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
                  disabled={loading}
                >
                  <Text style={dynamicStyles.changeIcon}>↻</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Note Input */}
          {selectedRestaurant && (
            <View style={dynamicStyles.noteSection}>
              <Text style={dynamicStyles.label}>Add a Note (Optional)</Text>
              <TextInput
                style={[dynamicStyles.noteInput, Shadows.sm]}
                placeholder="Why would you love to try this place?"
                placeholderTextColor={colors.textTertiary}
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={3}
                editable={!loading}
              />
            </View>
          )}

          {/* Submit Button */}
          <View style={dynamicStyles.footer}>
            <Button
              variant="primary"
              size="lg"
              onPress={handleSubmit}
              loading={loading}
              disabled={!selectedRestaurant || loading}
            >
              Suggest Restaurant
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onPress={handleClose}
              disabled={loading}
            >
              Cancel
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },

  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    maxHeight: '85%',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },

  title: {
    fontSize: 20,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
  },

  closeIcon: {
    fontSize: 24,
    color: colors.textTertiary,
    padding: Spacing.sm,
  },

  searchContainer: {
    marginBottom: Spacing.lg,
  },

  label: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.semiBold,
    color: colors.textSecondary,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
  },

  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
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
  },

  searchResultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: colors.background,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xs,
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

  selectedSection: {
    marginBottom: Spacing.lg,
  },

  selectedCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: colors.background,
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

  noteSection: {
    marginBottom: Spacing.lg,
  },

  noteInput: {
    backgroundColor: colors.background,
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

  footer: {
    gap: Spacing.sm,
  },
});

export default CravingSuggestSheet;
