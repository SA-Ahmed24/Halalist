import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  ScrollView,
  Modal,
  FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { groupsService } from '../../services/groups';
import { Group } from '../../types/groups';
import { GroupIcon, CheckCircleIcon } from '../../components/ui/Icons';

export default function CreateOutingScreen() {
  const router = useRouter();
  const { groupId } = useLocalSearchParams<{ groupId?: string }>();
  const { colors } = useTheme();
  const [group, setGroup] = useState<Group | null>(null);
  const [title, setTitle] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<any>(null);
  const [restaurantSearch, setRestaurantSearch] = useState('');
  const [outingDate, setOutingDate] = useState('');
  const [outingTime, setOutingTime] = useState('19:00');
  const [loading, setLoading] = useState(false);
  const [showRestaurantPicker, setShowRestaurantPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; restaurant?: string; date?: string }>({});

  // Mock restaurant list (in production, this would come from API)
  const mockRestaurants = [
    {
      id: 'rest1',
      name: 'Spice Route',
      cuisine_type: 'Indian',
      address: '123 Main St',
    },
    {
      id: 'rest2',
      name: 'Dragon Palace',
      cuisine_type: 'Chinese',
      address: '456 Oak Ave',
    },
    {
      id: 'rest3',
      name: 'La Bella Vita',
      cuisine_type: 'Italian',
      address: '789 Pine Rd',
    },
    {
      id: 'rest4',
      name: 'Tokyo Dreams',
      cuisine_type: 'Japanese',
      address: '321 Elm St',
    },
    {
      id: 'rest5',
      name: 'Al Forno',
      cuisine_type: 'Mediterranean',
      address: '654 Maple Ln',
    },
  ];

  useEffect(() => {
    if (groupId) {
      loadGroup();
    }
  }, [groupId]);

  const loadGroup = async () => {
    try {
      const data = await groupsService.getGroup(groupId!);
      setGroup(data);
    } catch (err) {
      console.error('Error loading group:', err);
    }
  };

  const validateForm = () => {
    const newErrors: typeof errors = {};

    if (!title.trim()) {
      newErrors.title = 'Outing title is required';
    }

    if (!selectedRestaurant) {
      newErrors.restaurant = 'Please select a restaurant';
    }

    if (!outingDate) {
      newErrors.date = 'Please select a date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreate = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      const [year, month, day] = outingDate.split('-');
      const [hours, minutes] = outingTime.split(':');
      const isoDateTime = `${year}-${month}-${day}T${hours}:${minutes}:00Z`;

      const outing = await groupsService.createOuting(groupId!, {
        group_id: groupId!,
        restaurant_id: selectedRestaurant.id,
        title: title.trim(),
        date: isoDateTime,
      });

      Alert.alert('Success', 'Outing created successfully!', [
        {
          text: 'OK',
          onPress: () => {
            router.replace(`/outing/${outing.id}`);
          },
        },
      ]);
    } catch (error) {
      console.error('Error creating outing:', error);
      Alert.alert('Error', 'Failed to create outing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredRestaurants = mockRestaurants.filter((r) =>
    r.name.toLowerCase().includes(restaurantSearch.toLowerCase()) ||
    r.cuisine_type.toLowerCase().includes(restaurantSearch.toLowerCase())
  );

  const generateDateOptions = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      dates.push({
        value: `${year}-${month}-${day}`,
        label: date.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
      });
    }
    return dates;
  };

  const generateTimeOptions = () => {
    const times = [];
    for (let hour = 11; hour <= 22; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const h = String(hour).padStart(2, '0');
        const m = String(minute).padStart(2, '0');
        times.push({
          value: `${h}:${m}`,
          label: new Date(`2024-01-01T${h}:${m}`).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          }),
        });
      }
    }
    return times;
  };

  const dateOptions = generateDateOptions();
  const timeOptions = generateTimeOptions();

  const dynamicStyles = createStyles(colors);

  return (
    <SafeAreaView style={dynamicStyles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={dynamicStyles.keyboardView}
      >
        <ScrollView style={dynamicStyles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={dynamicStyles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={dynamicStyles.backButton}>‹ Back</Text>
            </TouchableOpacity>
            <Text style={dynamicStyles.title}>Plan Outing</Text>
          </View>

          {/* Group Info */}
          {group && (
            <View style={dynamicStyles.groupBanner}>
              <GroupIcon size={24} color={colors.text} />
              <View style={dynamicStyles.groupBannerText}>
                <Text style={dynamicStyles.groupBannerName}>{group.name}</Text>
                <Text style={dynamicStyles.groupBannerMembers}>
                  {group.member_count} members
                </Text>
              </View>
            </View>
          )}

          {/* Form */}
          <View style={dynamicStyles.form}>
            {/* Title Field */}
            <View style={dynamicStyles.fieldContainer}>
              <Text style={dynamicStyles.label}>Outing Title</Text>
              <TextInput
                style={[dynamicStyles.input, errors.title && dynamicStyles.inputError]}
                placeholder="e.g., Weekend Dinner"
                placeholderTextColor={colors.textTertiary}
                value={title}
                onChangeText={setTitle}
                maxLength={50}
                editable={!loading}
              />
              {errors.title && (
                <Text style={dynamicStyles.errorText}>{errors.title}</Text>
              )}
            </View>

            {/* Restaurant Selection */}
            <View style={dynamicStyles.fieldContainer}>
              <Text style={dynamicStyles.label}>Restaurant</Text>
              <TouchableOpacity
                style={[dynamicStyles.selectButton, errors.restaurant && dynamicStyles.selectButtonError]}
                onPress={() => setShowRestaurantPicker(true)}
              >
                <Text style={dynamicStyles.selectButtonText}>
                  {selectedRestaurant ? selectedRestaurant.name : 'Select restaurant...'}
                </Text>
                <Text style={dynamicStyles.selectButtonArrow}>›</Text>
              </TouchableOpacity>
              {errors.restaurant && (
                <Text style={dynamicStyles.errorText}>{errors.restaurant}</Text>
              )}
            </View>

            {/* Date Field */}
            <View style={dynamicStyles.fieldContainer}>
              <Text style={dynamicStyles.label}>Date</Text>
              <TouchableOpacity
                style={[dynamicStyles.selectButton, errors.date && dynamicStyles.selectButtonError]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={dynamicStyles.selectButtonText}>
                  {outingDate
                    ? new Date(outingDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Select date...'}
                </Text>
                <Text style={dynamicStyles.selectButtonArrow}>›</Text>
              </TouchableOpacity>
              {errors.date && (
                <Text style={dynamicStyles.errorText}>{errors.date}</Text>
              )}
            </View>

            {/* Time Field */}
            {outingDate && (
              <View style={dynamicStyles.fieldContainer}>
                <Text style={dynamicStyles.label}>Time</Text>
                <TouchableOpacity
                  style={dynamicStyles.selectButton}
                  onPress={() => setShowTimePicker(true)}
                >
                  <Text style={dynamicStyles.selectButtonText}>{outingTime}</Text>
                  <Text style={dynamicStyles.selectButtonArrow}>›</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Info Box */}
            <View style={dynamicStyles.infoBox}>
              <Text style={dynamicStyles.infoLabel}>Info</Text>
              <Text style={dynamicStyles.infoText}>
                Group members will be notified and can RSVP to this outing.
              </Text>
            </View>
          </View>

          <View style={{ height: Spacing.xl }} />
        </ScrollView>

        {/* Create Button */}
        <View style={dynamicStyles.footer}>
          <TouchableOpacity
            style={[dynamicStyles.button, !title.trim() && dynamicStyles.buttonDisabled]}
            onPress={handleCreate}
            disabled={loading || !title.trim()}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={dynamicStyles.buttonText}>Plan Outing</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Restaurant Picker Modal */}
      <Modal
        visible={showRestaurantPicker}
        transparent={true}
        animationType="slide"
      >
        <View style={dynamicStyles.modalOverlay}>
          <View style={dynamicStyles.modalContent}>
            <View style={dynamicStyles.modalHeader}>
              <Text style={dynamicStyles.modalTitle}>Select Restaurant</Text>
              <TouchableOpacity onPress={() => setShowRestaurantPicker(false)}>
                <Text style={dynamicStyles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={dynamicStyles.searchInput}
              placeholder="Search restaurants..."
              placeholderTextColor={colors.textTertiary}
              value={restaurantSearch}
              onChangeText={setRestaurantSearch}
            />

            <FlatList
              data={filteredRestaurants}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={dynamicStyles.restaurantOption}
                  onPress={() => {
                    setSelectedRestaurant(item);
                    setShowRestaurantPicker(false);
                  }}
                >
                  <View>
                    <Text style={dynamicStyles.restaurantName}>{item.name}</Text>
                    <Text style={dynamicStyles.restaurantInfo}>
                      {item.cuisine_type} • {item.address}
                    </Text>
                  </View>
                  {selectedRestaurant?.id === item.id && (
                    <CheckCircleIcon size={20} color={colors.success} />
                  )}
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.id}
              scrollEnabled={true}
              style={dynamicStyles.modalList}
            />
          </View>
        </View>
      </Modal>

      {/* Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        transparent={true}
        animationType="slide"
      >
        <View style={dynamicStyles.modalOverlay}>
          <View style={dynamicStyles.modalContent}>
            <View style={dynamicStyles.modalHeader}>
              <Text style={dynamicStyles.modalTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <Text style={dynamicStyles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={dateOptions}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    dynamicStyles.dateOption,
                    outingDate === item.value && dynamicStyles.dateOptionActive,
                  ]}
                  onPress={() => {
                    setOutingDate(item.value);
                    setShowDatePicker(false);
                  }}
                >
                  <Text style={dynamicStyles.dateOptionText}>{item.label}</Text>
                  {outingDate === item.value && (
                    <CheckCircleIcon size={20} color={colors.success} />
                  )}
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.value}
              scrollEnabled={true}
              style={dynamicStyles.modalList}
            />
          </View>
        </View>
      </Modal>

      {/* Time Picker Modal */}
      <Modal
        visible={showTimePicker}
        transparent={true}
        animationType="slide"
      >
        <View style={dynamicStyles.modalOverlay}>
          <View style={dynamicStyles.modalContent}>
            <View style={dynamicStyles.modalHeader}>
              <Text style={dynamicStyles.modalTitle}>Select Time</Text>
              <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                <Text style={dynamicStyles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={timeOptions}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    dynamicStyles.timeOption,
                    outingTime === item.value && dynamicStyles.timeOptionActive,
                  ]}
                  onPress={() => {
                    setOutingTime(item.value);
                    setShowTimePicker(false);
                  }}
                >
                  <Text style={dynamicStyles.timeOptionText}>{item.label}</Text>
                  {outingTime === item.value && (
                    <CheckCircleIcon size={20} color={colors.success} />
                  )}
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.value}
              scrollEnabled={true}
              style={dynamicStyles.modalList}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  backButton: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.primary,
    marginRight: Spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
  },
  groupBanner: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    alignItems: 'center',
  },
  groupBannerText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  groupBannerName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
  },
  groupBannerMembers: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },
  form: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  fieldContainer: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    backgroundColor: colors.background,
  },
  inputError: {
    borderColor: colors.error,
  },
  selectButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: colors.background,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectButtonError: {
    borderColor: colors.error,
  },
  selectButtonText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    flex: 1,
  },
  selectButtonArrow: {
    fontSize: 20,
    color: colors.textTertiary,
    marginLeft: Spacing.sm,
  },
  errorText: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.error,
    marginTop: Spacing.xs,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.accentLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.primary,
    marginRight: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    ...Shadows.md,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
  },
  modalClose: {
    fontSize: 24,
    color: colors.textSecondary,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    marginBottom: Spacing.lg,
    backgroundColor: colors.background,
  },
  modalList: {
    marginBottom: Spacing.xl,
  },
  restaurantOption: {
    flexDirection: 'row',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  restaurantName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.xs,
  },
  restaurantInfo: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },
  dateOption: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateOptionActive: {
    backgroundColor: colors.accentLight,
  },
  dateOptionText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
  },
  timeOption: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeOptionActive: {
    backgroundColor: colors.accentLight,
  },
  timeOptionText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
  },
});

const dynamicStyles = createStyles({} as any);
