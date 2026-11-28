/**
 * Balance Detail Screen
 * Detailed balance/payment history between current user and one person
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
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { expensesService } from '../../services/expenses';
import { BalanceDetail } from '../../services/expenses';

export default function BalanceDetailScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();
  const otherUserId = Number(userId);

  const [balanceDetail, setBalanceDetail] = useState<BalanceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [settling, setSettling] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);

  useEffect(() => {
    loadBalanceDetail();
  }, [otherUserId]);

  const loadBalanceDetail = async () => {
    setLoading(true);
    try {
      const data = await expensesService.getBalanceDetail(otherUserId);
      setBalanceDetail(data);
    } catch (error) {
      console.error('Error loading balance detail:', error);
      Alert.alert('Error', 'Failed to load balance details.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackPress = () => {
    router.back();
  };

  const handleSettlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowSettleModal(true);
  };

  const handleConfirmSettle = async () => {
    if (!balanceDetail) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSettling(true);

    try {
      // Find unsettled payments and settle them
      const unsettledTransactions = balanceDetail.transactions.filter(
        (t) => !t.is_settled
      );

      // In a real app, you would mark these payments as settled via API
      // For now, just show success
      Alert.alert(
        'Success',
        `Marked ${unsettledTransactions.length} transaction(s) as settled!`
      );
      setShowSettleModal(false);
      loadBalanceDetail();
    } catch (error) {
      console.error('Error settling payment:', error);
      Alert.alert('Error', 'Failed to settle payment.');
    } finally {
      setSettling(false);
    }
  };

  const getInitials = (firstName: string, email: string): string => {
    return (firstName?.[0] || email[0] || '?').toUpperCase();
  };

  const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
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

  if (!balanceDetail) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Balance details not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const unsettledTransactions = balanceDetail.transactions.filter((t) => !t.is_settled);
  const settledTransactions = balanceDetail.transactions.filter((t) => t.is_settled);
  const isOwe = balanceDetail.direction === 'owe';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} activeOpacity={0.7}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Balance Details</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Content */}
      <FlatList
        ListHeaderComponent={
          <>
            {/* User Info Card */}
            <View style={styles.userCard}>
              <View style={[styles.avatar, isOwe && styles.avatarOwe]}>
                <Text style={styles.avatarText}>
                  {getInitials(
                    balanceDetail.user.first_name,
                    balanceDetail.user.email
                  )}
                </Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>
                  {balanceDetail.user.first_name || balanceDetail.user.email}
                </Text>
                <Text style={styles.userEmail}>{balanceDetail.user.email}</Text>
              </View>
            </View>

            {/* Balance Summary Card */}
            <View style={[styles.balanceSummaryCard, isOwe && styles.balanceSummaryCardOwe]}>
              <Text style={styles.balanceDirection}>
                {isOwe ? 'You owe' : 'Owed to you'}
              </Text>
              <Text
                style={[
                  styles.balanceSummaryAmount,
                  isOwe && styles.balanceSummaryAmountOwe,
                ]}
              >
                {formatCurrency(balanceDetail.amount)}
              </Text>
              {unsettledTransactions.length > 0 && (
                <TouchableOpacity
                  style={styles.settleButton}
                  onPress={handleSettlePress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.settleButtonText}>Mark as Settled</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Transaction History */}
            <View style={styles.historySection}>
              <Text style={styles.historyTitle}>Transaction History</Text>
            </View>
          </>
        }
        data={[
          ...unsettledTransactions.map((t) => ({
            ...t,
            status: 'unsettled' as const,
          })),
          ...settledTransactions.map((t) => ({
            ...t,
            status: 'settled' as const,
          })),
        ]}
        renderItem={({ item }) => (
          <View
            style={[
              styles.transactionCard,
              item.status === 'settled' && styles.transactionCardSettled,
            ]}
          >
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionAmount}>
                {formatCurrency(item.amount)}
              </Text>
              <Text style={styles.transactionDate}>{formatDate(item.created_at)}</Text>
            </View>

            <View style={styles.transactionStatus}>
              {item.status === 'settled' ? (
                <>
                  <Text style={styles.statusBadgeSettled}>✓</Text>
                  <Text style={styles.statusTextSettled}>
                    Settled {formatDate(item.settled_at || '')}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.statusBadgeUnsettled} />
                  <Text style={styles.statusTextUnsettled}>Pending</Text>
                </>
              )}
            </View>
          </View>
        )}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={styles.listContent}
        scrollEnabled={true}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptySubtitle}>
              Transactions will appear here as you split bills
            </Text>
          </View>
        }
      />

      {/* Settle Modal */}
      <Modal
        visible={showSettleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSettleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Mark as Settled?</Text>
            <Text style={styles.modalMessage}>
              Confirm that you've paid{' '}
              {balanceDetail.user.first_name || balanceDetail.user.email}{' '}
              {formatCurrency(balanceDetail.amount)}.
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => setShowSettleModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalButtonConfirm}
                onPress={handleConfirmSettle}
                disabled={settling}
                activeOpacity={0.8}
              >
                {settling ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.modalButtonConfirmText}>Confirm</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  listContent: {
    paddingVertical: spacing.lg,
  },
  userCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  avatarOwe: {
    backgroundColor: colors.debt,
  },
  avatarText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  userEmail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  balanceSummaryCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    backgroundColor: colors.settledLight,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  balanceSummaryCardOwe: {
    backgroundColor: colors.debtLight,
  },
  balanceDirection: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  balanceSummaryAmount: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.settled,
    marginBottom: spacing.lg,
  },
  balanceSummaryAmountOwe: {
    color: colors.debt,
  },
  settleButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  settleButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  historySection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  historyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  transactionCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: colors.debt,
  },
  transactionCardSettled: {
    borderLeftColor: colors.settled,
    opacity: 0.6,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionAmount: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  transactionDate: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  transactionStatus: {
    alignItems: 'flex-end',
    marginLeft: spacing.md,
  },
  statusBadgeSettled: {
    fontSize: fontSize.xl,
    color: colors.settled,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  statusBadgeUnsettled: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.debt,
    marginBottom: spacing.xs,
  },
  statusTextSettled: {
    fontSize: fontSize.xs,
    color: colors.settled,
    fontWeight: fontWeight.semibold,
  },
  statusTextUnsettled: {
    fontSize: fontSize.xs,
    color: colors.debt,
    fontWeight: fontWeight.semibold,
  },
  emptyContainer: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    marginHorizontal: spacing.lg,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modalButtonCancel: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonCancelText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  modalButtonConfirm: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonConfirmText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  errorText: {
    fontSize: fontSize.md,
    color: colors.error,
  },
});
