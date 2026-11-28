import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  FlatList,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { groupsService } from '../../services/groups';
import { Outing, OutingRSVP, OutingVerdict } from '../../types/groups';
import { FoodPlateIcon, MapPinIcon, StarIcon, StarOutlineIcon, CheckCircleIcon, WalletIcon } from '../../components/ui/Icons';

export default function OutingDetailScreen() {
  const { id, groupId } = useLocalSearchParams<{ id: string; groupId: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [outing, setOuting] = useState<Outing | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRSVPOptions, setShowRSVPOptions] = useState(false);
  const [showVerdictModal, setShowVerdictModal] = useState(false);
  const [verdictText, setVerdictText] = useState('');
  const [verdictRating, setVerdictRating] = useState(5);
  const [userRsvpStatus, setUserRsvpStatus] = useState<string | null>(null);
  const [submittingRSVP, setSubmittingRSVP] = useState(false);
  const [submittingVerdict, setSubmittingVerdict] = useState(false);

  useEffect(() => {
    if (id && groupId) {
      loadOuting();
    }
  }, [id, groupId]);

  const loadOuting = async () => {
    try {
      setLoading(true);
      const data = await groupsService.getOuting(groupId!, id!);
      setOuting(data);
    } catch (err) {
      console.error('Error loading outing:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRSVP = async (status: 'going' | 'maybe' | 'not_going') => {
    try {
      setSubmittingRSVP(true);
      await groupsService.rsvpOuting(groupId!, id!, { status });
      setUserRsvpStatus(status);
      setShowRSVPOptions(false);
      loadOuting();
    } catch (err) {
      console.error('Error submitting RSVP:', err);
      Alert.alert('Error', 'Failed to submit RSVP');
    } finally {
      setSubmittingRSVP(false);
    }
  };

  const handleSubmitVerdict = async () => {
    if (!verdictText.trim()) {
      Alert.alert('Error', 'Please enter a verdict');
      return;
    }

    try {
      setSubmittingVerdict(true);
      await groupsService.submitVerdict(groupId!, id!, {
        verdict: verdictText.trim(),
        rating: verdictRating,
      });
      setShowVerdictModal(false);
      setVerdictText('');
      setVerdictRating(5);
      loadOuting();
    } catch (err) {
      console.error('Error submitting verdict:', err);
      Alert.alert('Error', 'Failed to submit verdict');
    } finally {
      setSubmittingVerdict(false);
    }
  };

  const handleSplitBill = () => {
    router.push({
      pathname: '/billing/scan-receipt',
      params: { outingId: id },
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderRsvpPerson = ({ item }: { item: OutingRSVP }) => (
    <View style={dynamicStyles.rsvpPerson}>
      {item.user?.avatar ? (
        <Image source={{ uri: item.user.avatar }} style={dynamicStyles.rsvpAvatar} />
      ) : (
        <View style={dynamicStyles.rsvpAvatarPlaceholder}>
          <Text style={dynamicStyles.rsvpInitial}>
            {item.user?.firstName?.[0] || item.user?.username?.[0] || '?'}
          </Text>
        </View>
      )}
      <View style={dynamicStyles.rsvpInfo}>
        <Text style={dynamicStyles.rsvpName}>
          {item.user?.firstName || item.user?.username || 'Unknown'}
        </Text>
        <Text style={[dynamicStyles.rsvpStatus, getStatusColor(item.status)]}>
          {item.status}
        </Text>
      </View>
    </View>
  );

  const renderVerdict = ({ item }: { item: OutingVerdict }) => (
    <View style={dynamicStyles.verdictCard}>
      {item.user?.avatar ? (
        <Image source={{ uri: item.user.avatar }} style={dynamicStyles.verdictAvatar} />
      ) : (
        <View style={dynamicStyles.verdictAvatarPlaceholder}>
          <Text style={dynamicStyles.verdictInitial}>
            {item.user?.firstName?.[0] || item.user?.username?.[0] || '?'}
          </Text>
        </View>
      )}
      <View style={dynamicStyles.verdictContent}>
        <View style={dynamicStyles.verdictHeader}>
          <Text style={dynamicStyles.verdictName}>
            {item.user?.firstName || item.user?.username || 'Unknown'}
          </Text>
          <View style={dynamicStyles.ratingStars}>
            {[...Array(5)].map((_, i) => (
              <View key={i} style={{ marginLeft: Spacing.xs }}>
                {i < item.rating ? (
                  <StarIcon size={12} color={colors.primary} />
                ) : (
                  <StarOutlineIcon size={12} color={colors.border} />
                )}
              </View>
            ))}
          </View>
        </View>
        <Text style={dynamicStyles.verdictText}>{item.verdict}</Text>
      </View>
    </View>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'going':
        return { color: colors.success };
      case 'maybe':
        return { color: colors.warning };
      case 'not_going':
        return { color: colors.error };
      default:
        return { color: colors.textSecondary };
    }
  };

  const dynamicStyles = createStyles(colors);

  if (!outing) {
    return (
      <SafeAreaView style={dynamicStyles.container}>
        <View style={dynamicStyles.centerContent}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <Text style={dynamicStyles.errorText}>Failed to load outing</Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const goingCount = outing.rsvp_list?.filter((r) => r.status === 'going').length || 0;
  const maybeCount = outing.rsvp_list?.filter((r) => r.status === 'maybe').length || 0;

  return (
    <SafeAreaView style={dynamicStyles.container}>
      <ScrollView style={dynamicStyles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={dynamicStyles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={dynamicStyles.backButton}>‹ Back</Text>
          </TouchableOpacity>
        </View>

        {/* Restaurant Card */}
        {outing.restaurant && (
          <View style={dynamicStyles.restaurantCard}>
            {outing.restaurant.photo_url ? (
              <Image
                source={{ uri: outing.restaurant.photo_url }}
                style={dynamicStyles.restaurantImage}
              />
            ) : (
              <View style={dynamicStyles.restaurantImagePlaceholder}>
                <FoodPlateIcon size={56} color={colors.primary} />
              </View>
            )}
            <View style={dynamicStyles.restaurantInfo}>
              <Text style={dynamicStyles.restaurantName}>{outing.restaurant.name}</Text>
              {outing.restaurant.cuisine_type && (
                <Text style={dynamicStyles.restaurantCuisine}>{outing.restaurant.cuisine_type}</Text>
              )}
              {outing.restaurant.address && (
                <View style={dynamicStyles.addressRow}>
                  <MapPinIcon size={12} color={colors.textTertiary} />
                  <Text style={dynamicStyles.restaurantAddress}>{outing.restaurant.address}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Title and Date */}
        <View style={dynamicStyles.section}>
          <Text style={dynamicStyles.outingTitle}>{outing.title}</Text>
          <Text style={dynamicStyles.outingDate}>{formatDate(outing.date)}</Text>
        </View>

        {/* Status */}
        <View style={dynamicStyles.section}>
          <View
            style={[
              dynamicStyles.statusIndicator,
              outing.status === 'completed' && dynamicStyles.statusCompleted,
              outing.status === 'active' && dynamicStyles.statusActive,
            ]}
          >
            <Text style={dynamicStyles.statusLabel}>Status: {outing.status}</Text>
          </View>
        </View>

        {/* RSVP Section */}
        {outing.status !== 'completed' && (
          <View style={dynamicStyles.section}>
            <Text style={dynamicStyles.sectionTitle}>RSVP</Text>
            <View style={dynamicStyles.rsvpStats}>
              <View style={dynamicStyles.rsvpStat}>
                <Text style={dynamicStyles.rsvpStatNumber}>{goingCount}</Text>
                <Text style={dynamicStyles.rsvpStatLabel}>Going</Text>
              </View>
              <View style={dynamicStyles.rsvpStat}>
                <Text style={dynamicStyles.rsvpStatNumber}>{maybeCount}</Text>
                <Text style={dynamicStyles.rsvpStatLabel}>Maybe</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[dynamicStyles.rsvpButton, userRsvpStatus && dynamicStyles.rsvpButtonActive]}
              onPress={() => setShowRSVPOptions(!showRSVPOptions)}
              disabled={submittingRSVP}
            >
              <Text style={dynamicStyles.rsvpButtonText}>
                {userRsvpStatus ? (
                  <>
                    <CheckCircleIcon size={16} color={colors.surface} />
                    {' '}{userRsvpStatus}
                  </>
                ) : (
                  'RSVP'
                )}
              </Text>
            </TouchableOpacity>

            {showRSVPOptions && (
              <View style={dynamicStyles.rsvpOptions}>
                {['going', 'maybe', 'not_going'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      dynamicStyles.rsvpOption,
                      userRsvpStatus === status && dynamicStyles.rsvpOptionActive,
                    ]}
                    onPress={() => handleRSVP(status as any)}
                    disabled={submittingRSVP}
                  >
                    <Text style={dynamicStyles.rsvpOptionText}>{status}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {outing.rsvp_list && outing.rsvp_list.length > 0 && (
              <View style={dynamicStyles.rsvpList}>
                <Text style={dynamicStyles.rsvpListTitle}>RSVPs</Text>
                <FlatList
                  data={outing.rsvp_list}
                  renderItem={renderRsvpPerson}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              </View>
            )}
          </View>
        )}

        {/* Verdicts Section - only show if completed */}
        {outing.status === 'completed' && (
          <View style={dynamicStyles.section}>
            <View style={dynamicStyles.verdictSectionHeader}>
              <Text style={dynamicStyles.sectionTitle}>Verdicts</Text>
              <TouchableOpacity
                style={dynamicStyles.addVerdictButton}
                onPress={() => setShowVerdictModal(true)}
              >
                <Text style={dynamicStyles.addVerdictText}>+ Add</Text>
              </TouchableOpacity>
            </View>

            {outing.verdicts && outing.verdicts.length > 0 ? (
              <FlatList
                data={outing.verdicts}
                renderItem={renderVerdict}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                style={dynamicStyles.verdictsList}
              />
            ) : (
              <Text style={dynamicStyles.noVerdicts}>No verdicts yet</Text>
            )}
          </View>
        )}

        <View style={{ height: Spacing.xl }} />
      </ScrollView>

      {/* Split Bill Button */}
      {outing.status === 'completed' && (
        <View style={dynamicStyles.footer}>
          <TouchableOpacity
            style={dynamicStyles.splitButton}
            onPress={handleSplitBill}
            activeOpacity={0.8}
          >
            <WalletIcon size={16} color={colors.surface} />
            <Text style={dynamicStyles.splitButtonText}>Split Bill</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Verdict Modal */}
      <Modal visible={showVerdictModal} transparent={true} animationType="slide">
        <View style={dynamicStyles.modalOverlay}>
          <View style={dynamicStyles.modalContent}>
            <View style={dynamicStyles.modalHeader}>
              <Text style={dynamicStyles.modalTitle}>Your Verdict</Text>
              <TouchableOpacity onPress={() => setShowVerdictModal(false)}>
                <Text style={dynamicStyles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={dynamicStyles.modalForm}>
              {/* Rating */}
              <View style={dynamicStyles.formField}>
                <Text style={dynamicStyles.formLabel}>Rating</Text>
                <View style={dynamicStyles.ratingPicker}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => setVerdictRating(star)}
                      style={dynamicStyles.ratingOption}
                    >
                      {star <= verdictRating ? (
                        <StarIcon size={28} color={colors.primary} />
                      ) : (
                        <StarOutlineIcon size={28} color={colors.border} />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Verdict Text */}
              <View style={dynamicStyles.formField}>
                <Text style={dynamicStyles.formLabel}>Your Verdict</Text>
                <TextInput
                  style={dynamicStyles.verdictInput}
                  placeholder="What did you think?"
                  placeholderTextColor={colors.textTertiary}
                  value={verdictText}
                  onChangeText={setVerdictText}
                  multiline={true}
                  numberOfLines={4}
                  maxLength={200}
                  textAlignVertical="top"
                />
                <Text style={dynamicStyles.charCount}>
                  {verdictText.length}/200
                </Text>
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={dynamicStyles.submitButton}
                onPress={handleSubmitVerdict}
                disabled={submittingVerdict || !verdictText.trim()}
              >
                {submittingVerdict ? (
                  <ActivityIndicator color={colors.surface} />
                ) : (
                  <Text style={dynamicStyles.submitButtonText}>Submit Verdict</Text>
                )}
              </TouchableOpacity>
            </View>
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
  content: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    fontFamily: Fonts.dmSans.regular,
    color: colors.error,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  backButton: {
    fontSize: 24,
    color: colors.primary,
  },
  restaurantCard: {
    backgroundColor: colors.surface,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.md,
  },
  restaurantImage: {
    width: '100%',
    height: 180,
  },
  restaurantImagePlaceholder: {
    width: '100%',
    height: 180,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  restaurantInfo: {
    padding: Spacing.md,
  },
  restaurantName: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.xs,
  },
  restaurantCuisine: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  restaurantAddress: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textTertiary,
    marginLeft: Spacing.xs,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.md,
  },
  outingTitle: {
    fontSize: 24,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
    marginBottom: Spacing.sm,
  },
  outingDate: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },
  statusIndicator: {
    backgroundColor: colors.warning,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    alignSelf: 'flex-start',
  },
  statusActive: {
    backgroundColor: colors.warning,
  },
  statusCompleted: {
    backgroundColor: colors.success,
  },
  statusLabel: {
    fontSize: 13,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
    textTransform: 'capitalize',
  },
  rsvpStats: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  rsvpStat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    marginRight: Spacing.sm,
    ...Shadows.sm,
  },
  rsvpStatNumber: {
    fontSize: 20,
    fontFamily: Fonts.outfit.bold,
    color: colors.primary,
    marginBottom: Spacing.xs,
  },
  rsvpStatLabel: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
  },
  rsvpButton: {
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  rsvpButtonActive: {
    backgroundColor: colors.success,
  },
  rsvpButtonText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
  },
  rsvpOptions: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  rsvpOption: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rsvpOptionActive: {
    backgroundColor: colors.accentLight,
  },
  rsvpOptionText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    textTransform: 'capitalize',
  },
  rsvpList: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  rsvpListTitle: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.md,
  },
  rsvpPerson: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rsvpAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: Spacing.md,
  },
  rsvpAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  rsvpInitial: {
    fontSize: 14,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
  },
  rsvpInfo: {
    flex: 1,
  },
  rsvpName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.xs,
  },
  rsvpStatus: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    textTransform: 'capitalize',
  },
  verdictSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  addVerdictButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.md,
  },
  addVerdictText: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
  },
  verdictsList: {
    marginTop: Spacing.md,
  },
  verdictCard: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    flexDirection: 'row',
    ...Shadows.sm,
  },
  verdictAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: Spacing.md,
  },
  verdictAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accentLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  verdictInitial: {
    fontSize: 16,
    fontFamily: Fonts.outfit.bold,
    color: colors.text,
  },
  verdictContent: {
    flex: 1,
  },
  verdictHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  verdictName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
  },
  ratingStars: {
    flexDirection: 'row',
  },
  verdictText: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  noVerdicts: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  splitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    ...Shadows.md,
  },
  splitButtonText: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
    marginLeft: Spacing.sm,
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
  modalForm: {
    marginBottom: Spacing.lg,
  },
  formField: {
    marginBottom: Spacing.lg,
  },
  formLabel: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.text,
    marginBottom: Spacing.sm,
  },
  ratingPicker: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  ratingOption: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  verdictInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    color: colors.text,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
    color: colors.textTertiary,
    marginTop: Spacing.xs,
    textAlign: 'right',
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  submitButtonText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    color: colors.surface,
  },
});

const dynamicStyles = createStyles({} as any);
