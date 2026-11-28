import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
} from 'react-native';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { HalalType, RestaurantFilters } from '../../types/restaurant';
import Chip from '../ui/Chip';
import Button from '../ui/Button';

interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: RestaurantFilters) => void;
  initialFilters?: RestaurantFilters;
}

const CUISINE_TYPES = [
  'Italian',
  'Middle Eastern',
  'Indian',
  'Turkish',
  'Pakistani',
  'Malaysian',
  'Moroccan',
  'Egyptian',
  'Lebanese',
  'Persian',
];

const HALAL_TYPES: { label: string; value: HalalType }[] = [
  { label: 'Hand Slaughter', value: 'hand_slaughter' },
  { label: 'Machine Slaughter', value: 'machine_slaughter' },
  { label: 'Certified', value: 'certified' },
  { label: 'Muslim Owned', value: 'muslim_owned' },
];

const PRICE_RANGES = ['$', '$$', '$$$', '$$$$'];

const SORT_OPTIONS = [
  { label: 'Distance', value: 'distance' },
  { label: 'Rating', value: 'rating' },
  { label: 'Newest', value: 'newest' },
];

const FilterSheet: React.FC<FilterSheetProps> = ({
  visible,
  onClose,
  onApply,
  initialFilters,
}) => {
  const { colors } = useTheme();
  const [cuisineType, setCuisineType] = useState<string | undefined>(
    initialFilters?.cuisine_type
  );
  const [halalType, setHalalType] = useState<HalalType | undefined>(
    initialFilters?.halal_type
  );
  const [priceRange, setPriceRange] = useState<string | undefined>(
    initialFilters?.price_range
  );
  const [sortBy, setSortBy] = useState<string | undefined>(
    initialFilters?.ordering
  );

  const handleApply = () => {
    const filters: RestaurantFilters = {};
    if (cuisineType) filters.cuisine_type = cuisineType;
    if (halalType) filters.halal_type = halalType;
    if (priceRange) filters.price_range = priceRange;
    if (sortBy) filters.ordering = sortBy as any;

    onApply(filters);
    onClose();
  };

  const handleClearAll = () => {
    setCuisineType(undefined);
    setHalalType(undefined);
    setPriceRange(undefined);
    setSortBy(undefined);
  };

  const screenHeight = Dimensions.get('window').height;
  const sheetHeight = screenHeight * 0.85;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* Backdrop */}
      <TouchableOpacity
        style={styles.backdrop}
        onPress={onClose}
        activeOpacity={1}
      />

      {/* Filter Sheet */}
      <View style={[styles.sheet, { height: sheetHeight, backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Filters</Text>
          <TouchableOpacity onPress={onClose}>
            <View style={styles.closeButton}>
              <Text style={[{ color: colors.textSecondary }]}>✕</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Scrollable Content */}
        <ScrollView
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Cuisine Type Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Cuisine Type</Text>
            <View style={styles.chipContainer}>
              {CUISINE_TYPES.map((cuisine) => (
                <Chip
                  key={cuisine}
                  label={cuisine}
                  selected={cuisineType === cuisine}
                  onPress={() =>
                    setCuisineType(
                      cuisineType === cuisine ? undefined : cuisine
                    )
                  }
                  variant="small"
                  style={styles.chip}
                />
              ))}
            </View>
          </View>

          {/* Halal Type Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Halal Type</Text>
            <View style={styles.chipContainer}>
              {HALAL_TYPES.map(({ label, value }) => (
                <Chip
                  key={value}
                  label={label}
                  selected={halalType === value}
                  onPress={() =>
                    setHalalType(halalType === value ? undefined : value)
                  }
                  variant="small"
                  style={styles.chip}
                />
              ))}
            </View>
          </View>

          {/* Price Range Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Price Range</Text>
            <View style={styles.chipContainer}>
              {PRICE_RANGES.map((price) => (
                <Chip
                  key={price}
                  label={price}
                  selected={priceRange === price}
                  onPress={() =>
                    setPriceRange(priceRange === price ? undefined : price)
                  }
                  variant="small"
                  style={styles.chip}
                />
              ))}
            </View>
          </View>

          {/* Sort By Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Sort By</Text>
            <View style={styles.chipContainer}>
              {SORT_OPTIONS.map(({ label, value }) => (
                <Chip
                  key={value}
                  label={label}
                  selected={sortBy === value}
                  onPress={() =>
                    setSortBy(sortBy === value ? undefined : value)
                  }
                  variant="small"
                  style={styles.chip}
                />
              ))}
            </View>
          </View>
        </ScrollView>

        {/* Footer Buttons */}
        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Button
            variant="ghost"
            size="md"
            onPress={handleClearAll}
            style={styles.clearButton}
          >
            Clear All
          </Button>
          <Button
            variant="primary"
            size="md"
            onPress={handleApply}
            style={styles.applyButton}
          >
            Apply Filters
          </Button>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },

  sheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    ...Shadows.lg,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },

  headerTitle: {
    fontSize: 20,
    fontFamily: Fonts.outfit.bold,
  },

  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },

  scrollContent: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },

  section: {
    marginBottom: Spacing.xl,
  },

  sectionTitle: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.md,
  },

  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },

  chip: {
    marginBottom: Spacing.sm,
  },

  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderTopWidth: 1,
  },

  clearButton: {
    flex: 1,
  },

  applyButton: {
    flex: 1,
  },
});

export default FilterSheet;
