/**
 * Expenses - Balances Overview Screen
 * Show all unsettled balances at a glance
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
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../utils/theme';
import { expensesService } from '../../services/expenses';
import { Balance } from '../../types';

export default function ExpensesScreen() {
  const router = useRouter();

  const [balances, setBalances] = useState<Balance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadBalances();
    }, [])
  );

  const loadBalances = async () => {
    setLoading(true);
    try {
      const data = await expensesService.getBalances();
      setBalances(data);
    } catch (error) {
      console.error('Error loading balances:', error);
      Alert.alert('Error', 'Failed to load balances.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await expensesService.getBalances();
      setBalances(data);
    } catch (error) {
      console.error('Error refreshing balances:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleBalancePress = (userId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/expenses/${userId}`);
  };

  const calculateTotals = () => {
    let totalOwed = 0;
    let totalOwe = 0;

    balances.forEach((balance) => {
      if (balance.direction === 'owed') {
        totalOwed += balance.amount;
      } else {
        totalOwe += balance.amount;
      }
    });

    return { totalOwed, totalOwe };
  };

  const getInitials = (name: string, email: string): string => {
    return (name?.[0] || email[0] || '?').toUpperCase();
  };

  const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;
  };

  const { totalOwed, totalOwe } = calculateTotals();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Expenses</Text>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, styles.oweCard]}>
          <Text style={styles.summaryLabel}>You Owe</Text>
          <Text style={styles.summaryAmount}>{formatCurrency(totalOwe)}</Text>
        </View>
        <View style={[styles.summaryCard, styles.owedCard]}>
          <Text style={styles.summaryLabel}>You're Owed</Text>
          <Text style={styles.summaryAmount}>{formatCurrency(totalOwed)}</Text>
        </View>
      </View>

      {/* Balances List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : balances.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>All Settled!</Text>
          <Text style={styles.emptySubtitle}>No outstanding balances</Text>
        </View>
      ) : (
        <FlatList
          data={balances}
          renderItem={({ item }) => {
            const userName =
              item.user.first_name || item.user.email.split('@')[0] || item.user.email;
            const isOwe = item.direction === 'owe';

            return (
              <TouchableOpacity
                style={styles.balanceCard}
                onPress={() => handleBalancePress(item.user.id)}
                activeOpacity={0.7}
              >
                <View style={styles.balanceContent}>
                  <View style={styles.userInfo}>
                    <View style={[styles.avatar, isOwe && styles.avatarOwe]}>
                      <Text style={styles.avatarText}>{getInitials(item.user.first_name, item.user.email)}</Text>
                    </View>
                    <View style={styles.userDetails}>
                      <Text style={styles.userName}>{userName}</Text>
                      <Text style={styles.userEmail}>{item.user.email}</Text>
                    </View>
                  </View>

                  <View style={styles.balanceInfo}>
                    <Text style={[styles.balanceLabel, isOwe && styles.balanceLabelOwe]}>
                      {isOwe ? 'You owe' : 'Owed to you'}
                    </Text>
                    <Text
                      style={[
                        styles.balanceAmount,
                        isOwe ? styles.balanceAmountOwe : styles.balanceAmountOwed,
                      ]}
                    >
                      {formatCurrency(item.amount)}
                    </Text>
                  </View>
                </View>

                <View style={styles.arrowIcon}>
                  <Text style={styles.arrowText}>→</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          keyExtractor={(item) => item.user.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  emptySubtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  summaryCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  oweCard: {
    backgroundColor: colors.debtLight,
  },
  owedCard: {
    backgroundColor: colors.settledLight,
  },
  summaryLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  summaryAmount: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  balanceCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  avatarOwe: {
    backgroundColor: colors.debt,
  },
  avatarText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  userEmail: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  balanceInfo: {
    alignItems: 'flex-end',
    marginLeft: spacing.md,
  },
  balanceLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  balanceLabelOwe: {
    color: colors.debt,
  },
  balanceAmount: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.settled,
  },
  balanceAmountOwe: {
    color: colors.debt,
  },
  balanceAmountOwed: {
    color: colors.settled,
  },
  arrowIcon: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  arrowText: {
    fontSize: fontSize.lg,
    color: colors.textLight,
  },
});
