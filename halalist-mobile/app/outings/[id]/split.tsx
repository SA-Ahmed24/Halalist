/**
 * Bill Split Screen
 * Choose split mode, assign items, and see who owes what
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
  FlatList,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../../utils/theme';
import { expensesService } from '../../../services/expenses';
import { groupsService } from '../../../services/groups';
import { BillSplit, Outing, User, ReceiptItem } from '../../../types';

type SplitMode = 'equal' | 'by_item' | 'single_payer' | 'treat';

interface PersonDebt {
  user: User;
  amount: number;
}

export default function BillSplitScreen() {
  const router = useRouter();
  const { id, receiptId } = useLocalSearchParams();
  const outingId = Number(id);
  const receipt_id = receiptId ? Number(receiptId) : undefined;

  const [outing, setOuting] = useState<Outing | null>(null);
  const [bill, setBill] = useState<BillSplit | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [selectedPayer, setSelectedPayer] = useState<User | null>(null);
  const [itemAssignments, setItemAssignments] = useState<Map<number, User>>(new Map());
  const [showPayerModal, setShowPayerModal] = useState(false);
  const [debts, setDebts] = useState<PersonDebt[]>([]);

  useEffect(() => {
    loadData();
  }, [outingId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const outingData = await groupsService.getOuting(outingId);
      setOuting(outingData);

      // Try to load existing bill split if available
      // TODO: This would require a getOutingBill endpoint
      // For now, set first attendee as default payer
      if (outingData.attendees && outingData.attendees.length > 0) {
        setSelectedPayer(outingData.attendees[0].user);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load outing data.');
    } finally {
      setLoading(false);
    }
  };

  const calculateDebts = () => {
    if (!outing || !selectedPayer || !bill) return;

    const attendees = outing.attendees?.map((a) => a.user) || [];
    const newDebts: PersonDebt[] = [];

    if (splitMode === 'equal') {
      const perPerson = bill.total_amount / attendees.length;
      attendees.forEach((user) => {
        if (user.id !== selectedPayer.id) {
          newDebts.push({ user, amount: perPerson });
        }
      });
    } else if (splitMode === 'by_item' && bill.items) {
      const debtMap = new Map<number, number>();

      bill.items.forEach((item) => {
        const assignedUserId = itemAssignments.get(item.id)?.id;
        if (assignedUserId && assignedUserId !== selectedPayer.id) {
          debtMap.set(
            assignedUserId,
            (debtMap.get(assignedUserId) || 0) + item.price
          );
        }
      });

      debtMap.forEach((amount, userId) => {
        const user = attendees.find((u) => u.id === userId);
        if (user) {
          newDebts.push({ user, amount });
        }
      });
    } else if (splitMode === 'single_payer') {
      // Single payer: one person paid, everyone owes them equal share
      const perPerson = bill.total_amount / attendees.length;
      attendees.forEach((user) => {
        if (user.id !== selectedPayer.id) {
          newDebts.push({ user, amount: perPerson });
        }
      });
    }
    // treat mode: no debts

    setDebts(newDebts);
  };

  useEffect(() => {
    if (bill && selectedPayer) {
      calculateDebts();
    }
  }, [splitMode, selectedPayer, itemAssignments, bill]);

  const handleSaveSplit = async () => {
    if (!selectedPayer || !bill) {
      Alert.alert('Error', 'Please select a payer and bill mode.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);

    try {
      // Update or create bill split
      if (bill.id) {
        // Update existing
        await expensesService.updateBillSplit(bill.id, {
          split_mode: splitMode,
          payer_id: selectedPayer.id,
          total_amount: bill.total_amount,
        });
      } else {
        // Create new
        const newBill = await expensesService.createBillSplit({
          outing_id: outingId,
          receipt_id,
          split_mode: splitMode,
          payer_id: selectedPayer.id,
          total_amount: bill.total_amount,
        });
        setBill(newBill);
      }

      Alert.alert('Success', 'Bill split saved! Payments created.');
      router.push(`/outings/${outingId}`);
    } catch (error) {
      console.error('Error saving bill split:', error);
      Alert.alert('Error', 'Failed to save bill split.');
    } finally {
      setSaving(false);
    }
  };

  const handleBackPress = () => {
    router.back();
  };

  const getInitials = (user: User): string => {
    return (user.first_name?.[0] || user.email[0] || '?').toUpperCase();
  };

  const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;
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

  const attendees = outing.attendees?.map((a) => a.user) || [];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} activeOpacity={0.7}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Split Bill</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Split Mode Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How to Split?</Text>
          <View style={styles.splitModesContainer}>
            {(['equal', 'by_item', 'single_payer', 'treat'] as SplitMode[]).map(
              (mode) => (
                <TouchableOpacity
                  key={mode}
                  style={[
                    styles.splitModeButton,
                    splitMode === mode && styles.splitModeButtonActive,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSplitMode(mode);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.splitModeButtonText,
                      splitMode === mode && styles.splitModeButtonTextActive,
                    ]}
                  >
                    {mode === 'equal'
                      ? 'Equal Split'
                      : mode === 'by_item'
                      ? 'By Item'
                      : mode === 'single_payer'
                      ? 'Single Payer'
                      : 'Treat'}
                  </Text>
                  <Text
                    style={[
                      styles.splitModeDescription,
                      splitMode === mode && styles.splitModeDescriptionActive,
                    ]}
                  >
                    {mode === 'equal'
                      ? 'Divide equally'
                      : mode === 'by_item'
                      ? 'Assign items'
                      : mode === 'single_payer'
                      ? 'One person paid'
                      : 'One treats all'}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>
        </View>

        {/* Payer Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Who Paid?</Text>
          {selectedPayer ? (
            <TouchableOpacity
              style={styles.payerCard}
              onPress={() => setShowPayerModal(true)}
              activeOpacity={0.7}
            >
              <View style={styles.payerAvatar}>
                <Text style={styles.payerAvatarText}>{getInitials(selectedPayer)}</Text>
              </View>
              <View style={styles.payerInfo}>
                <Text style={styles.payerName}>
                  {selectedPayer.first_name || selectedPayer.email}
                </Text>
                <Text style={styles.payerEmail}>{selectedPayer.email}</Text>
              </View>
              <Text style={styles.changeButton}>Change</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.selectPayerButton}
              onPress={() => setShowPayerModal(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.selectPayerButtonText}>Select Payer</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Items Assignment (for by_item mode) */}
        {splitMode === 'by_item' && bill?.items && bill.items.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Assign Items</Text>
            <FlatList
              data={bill.items}
              renderItem={({ item, index }) => {
                const assignedUser = itemAssignments.get(item.id);
                return (
                  <TouchableOpacity
                    style={styles.itemAssignmentCard}
                    onPress={() => {
                      // TODO: Show modal to assign item to user
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.assignmentInfo}>
                      <Text style={styles.assignmentItemName}>{item.name}</Text>
                      <Text style={styles.assignmentItemPrice}>
                        {formatCurrency(item.price)}
                      </Text>
                    </View>
                    <View style={styles.assignedTo}>
                      {assignedUser ? (
                        <>
                          <View style={styles.assignedAvatar}>
                            <Text style={styles.assignedAvatarText}>
                              {getInitials(assignedUser)}
                            </Text>
                          </View>
                          <Text style={styles.assignedName}>
                            {assignedUser.first_name || assignedUser.email}
                          </Text>
                        </>
                      ) : (
                        <Text style={styles.unassignedText}>Tap to assign</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              }}
              keyExtractor={(item, index) => index.toString()}
              scrollEnabled={false}
            />
          </View>
        )}

        {/* Debts Summary */}
        {debts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Who Owes What</Text>
            <FlatList
              data={debts}
              renderItem={({ item }) => (
                <View style={styles.debtCard}>
                  <View style={styles.debtInfo}>
                    <View style={styles.debtAvatar}>
                      <Text style={styles.debtAvatarText}>{getInitials(item.user)}</Text>
                    </View>
                    <Text style={styles.debtUserName}>
                      {item.user.first_name || item.user.email}
                    </Text>
                  </View>
                  <View style={styles.debtAmount}>
                    <Text style={styles.debtAmountText}>owes</Text>
                    <Text style={styles.debtAmountValue}>
                      {formatCurrency(item.amount)}
                    </Text>
                  </View>
                </View>
              )}
              keyExtractor={(item) => item.user.id.toString()}
              scrollEnabled={false}
            />
          </View>
        )}

        {splitMode === 'treat' && (
          <View style={styles.treatCard}>
            <Text style={styles.treatTitle}>This is a Treat!</Text>
            <Text style={styles.treatDescription}>
              {selectedPayer?.first_name || 'The payer'} is treating everyone. No debts will
              be created.
            </Text>
          </View>
        )}

        {/* Save Button */}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveSplit}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>Save Bill Split</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Payer Selection Modal */}
      <Modal
        visible={showPayerModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPayerModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowPayerModal(false)}>
              <Text style={styles.modalCloseText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Select Payer</Text>
            <View style={{ width: 60 }} />
          </View>

          <FlatList
            data={attendees}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.payerOption}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedPayer(item);
                  setShowPayerModal(false);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.payerOptionAvatar}>
                  <Text style={styles.payerOptionAvatarText}>{getInitials(item)}</Text>
                </View>
                <View style={styles.payerOptionInfo}>
                  <Text style={styles.payerOptionName}>
                    {item.first_name || item.email}
                  </Text>
                  <Text style={styles.payerOptionEmail}>{item.email}</Text>
                </View>
                {selectedPayer?.id === item.id && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.payerList}
          />
        </SafeAreaView>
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
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingVertical: spacing.lg,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xxl,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  splitModesContainer: {
    gap: spacing.md,
  },
  splitModeButton: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border,
  },
  splitModeButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  splitModeButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  splitModeButtonTextActive: {
    color: colors.primary,
  },
  splitModeDescription: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  splitModeDescriptionActive: {
    color: colors.primary,
  },
  payerCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  payerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  payerAvatarText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  payerInfo: {
    flex: 1,
  },
  payerName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  payerEmail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  changeButton: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  selectPayerButton: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectPayerButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  itemAssignmentCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  assignmentInfo: {
    flex: 1,
  },
  assignmentItemName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  assignmentItemPrice: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  assignedTo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  assignedAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  assignedAvatarText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  assignedName: {
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  unassignedText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  debtCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: colors.debt,
  },
  debtInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  debtAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  debtAvatarText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  debtUserName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  debtAmount: {
    alignItems: 'flex-end',
  },
  debtAmountText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  debtAmountValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.debt,
  },
  treatCard: {
    backgroundColor: colors.accentLight,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  treatTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.accent,
    marginBottom: spacing.sm,
  },
  treatDescription: {
    fontSize: fontSize.sm,
    color: colors.accent,
    lineHeight: 18,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  saveButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalCloseText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    fontWeight: fontWeight.semibold,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  payerList: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  payerOption: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  payerOptionAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  payerOptionAvatarText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  payerOptionInfo: {
    flex: 1,
  },
  payerOptionName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  payerOptionEmail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  checkmark: {
    fontSize: fontSize.xl,
    color: colors.primary,
    fontWeight: fontWeight.bold,
  },
  errorText: {
    fontSize: fontSize.md,
    color: colors.error,
  },
});
