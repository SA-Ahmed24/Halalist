/**
 * Outing Detail Screen
 * View outing details, attendees, and manage outing status
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { groupsService } from '../../services/groups';
import { Outing } from '../../types';

export default function OutingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const outingId = Number(id);

  const [outing, setOuting] = useState<Outing | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadOuting();
  }, [outingId]);

  const loadOuting = async () => {
    setLoading(true);
    try {
      const data = await groupsService.getOuting(outingId);
      setOuting(data);
    } catch (error) {
      console.error('Error loading outing:', error);
      Alert.alert('Error', 'Failed to load outing details.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackPress = () => {
    router.back();
  };

  const handleRestaurantPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (outing?.restaurant) {
      router.push(`/restaurant/${outing.restaurant.id}`);
    }
  };

  const handleAddPhoto = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Add Photo', 'Photo upload coming in next update!');
  };

  const handleStartOuting = async () => {
    if (!outing) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActionLoading(true);

    try {
      const updated = await groupsService.updateOuting(outing.id, {
        status: 'active',
      });
      setOuting(updated);
      Alert.alert('Success', 'Outing started!');
    } catch (error) {
      console.error('Error starting outing:', error);
      Alert.alert('Error', 'Failed to start outing.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteOuting = async () => {
    if (!outing) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActionLoading(true);

    try {
      const updated = await groupsService.updateOuting(outing.id, {
        status: 'completed',
      });
      setOuting(updated);
      Alert.alert('Success', 'Outing marked as complete!');
    } catch (error) {
      console.error('Error completing outing:', error);
      Alert.alert('Error', 'Failed to complete outing.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleScanReceipt = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Scan Receipt', 'Coming soon in next update!');
  };

  const handleViewBill = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('View Bill', 'Coming soon in next update!');
  };

  const handleViewReceipt = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('View Receipt', 'Coming soon in next update!');
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'planned':
        return colors.info;
      case 'active':
        return colors.primary;
      case 'completed':
        return colors.textLight;
      case 'cancelled':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!outing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Outing not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const attendeeCount = outing.attendees?.length || 0;
  const attendees = (outing.attendees || []).slice(0, 5);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} activeOpacity={0.7}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {outing.title}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section - Photo or Placeholder */}
        <View style={styles.heroContainer}>
          {outing.photo ? (
            <Image
              source={{ uri: outing.photo }}
              style={styles.heroImage}
            />
          ) : (
            <TouchableOpacity
              style={styles.heroPlaceholder}
              onPress={handleAddPhoto}
              activeOpacity={0.7}
            >
              <Text style={styles.heroPlaceholderIcon}>📷</Text>
              <Text style={styles.heroPlaceholderText}>Add Group Photo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <TouchableOpacity
            onPress={handleRestaurantPress}
            activeOpacity={0.7}
          >
            <Text style={styles.restaurantName}>{outing.restaurant.name}</Text>
          </TouchableOpacity>

          <Text style={styles.dateText}>{formatDate(outing.outing_date)}</Text>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(outing.status) },
            ]}
          >
            <Text style={styles.statusBadgeText}>{outing.status}</Text>
          </View>
        </View>

        {/* Attendees Section */}
        <View style={styles.attendeesSection}>
          <Text style={styles.attendeesTitle}>
            Who's Coming ({attendeeCount})
          </Text>
          <View style={styles.attendeesRow}>
            {attendees.map((attendee, index) => (
              <View
                key={attendee.id}
                style={[
                  styles.attendeeAvatar,
                  { marginLeft: index > 0 ? -8 : 0, zIndex: attendees.length - index },
                ]}
              >
                <Text style={styles.attendeeAvatarText}>
                  {(attendee.user?.first_name?.[0] || attendee.user?.email?.[0] || '?').toUpperCase()}
                </Text>
              </View>
            ))}
            {attendeeCount > 5 && (
              <View
                style={[
                  styles.attendeeAvatar,
                  styles.attendeeAvatarMore,
                  { marginLeft: -8 },
                ]}
              >
                <Text style={styles.attendeeAvatarText}>+{attendeeCount - 5}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons Section */}
        <View style={styles.actionsSection}>
          {outing.status === 'planned' && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleStartOuting}
              disabled={actionLoading}
              activeOpacity={0.8}
            >
              {actionLoading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Start Outing</Text>
              )}
            </TouchableOpacity>
          )}

          {outing.status === 'active' && (
            <>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleCompleteOuting}
                disabled={actionLoading}
                activeOpacity={0.8}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.primaryButtonText}>Complete Outing</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleScanReceipt}
                activeOpacity={0.8}
              >
                <Text style={styles.secondaryButtonText}>Scan Receipt</Text>
              </TouchableOpacity>
            </>
          )}

          {outing.status === 'completed' && (
            <>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleViewBill}
                activeOpacity={0.8}
              >
                <Text style={styles.secondaryButtonText}>View Bill</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleViewReceipt}
                activeOpacity={0.8}
              >
                <Text style={styles.secondaryButtonText}>View Receipt</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* View Restaurant Link */}
        <TouchableOpacity
          style={styles.viewRestaurantLink}
          onPress={handleRestaurantPress}
          activeOpacity={0.7}
        >
          <Text style={styles.viewRestaurantLinkText}>
            View Restaurant →
          </Text>
        </TouchableOpacity>

        {/* Description */}
        {outing.description && (
          <View style={styles.descriptionSection}>
            <Text style={styles.descriptionLabel}>Details</Text>
            <Text style={styles.descriptionText}>{outing.description}</Text>
          </View>
        )}
      </ScrollView>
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
    marginHorizontal: spacing.md,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingVertical: spacing.lg,
  },
  heroContainer: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: colors.white,
    height: 200,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
  },
  heroPlaceholderIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  heroPlaceholderText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  restaurantName: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  dateText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.white,
    textTransform: 'capitalize',
  },
  attendeesSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  attendeesTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  attendeesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attendeeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  attendeeAvatarMore: {
    backgroundColor: colors.primaryLight,
  },
  attendeeAvatarText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  actionsSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  secondaryButton: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  viewRestaurantLink: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  viewRestaurantLinkText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  descriptionSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
  },
  descriptionLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  descriptionText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  errorText: {
    fontSize: fontSize.md,
    color: colors.error,
  },
});
