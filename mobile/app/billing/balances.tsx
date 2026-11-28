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
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { billingService } from '../../services/billing';
import { Balance, BalancesSummary } from '../../types/billing';
import { WalletIcon, SparkleIcon } from '../../components/ui/Icons';

export default function BalancesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [summary, setSummary] = useState<BalancesSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [settlingId, setSettlingId] = useState<string | null>(null);

  useEffect(() => {
    loadBalances();
  }, []);

  const loadBalances = async () => {
    try {
      setLoading(true);
      const data = await billingService.getBalancesSummary();
      setSummary(data);
    } catch (err) {
      console.error('Error loading balances:', err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await billingService.getBalancesSummary();
      setSummary(data);
    } catch (err) {
      console.error('Error refreshing balances:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSettleBalance = async (balanceId: string) => {
    try {
      setSettlingId(balanceId);
      await billingService.settleBalance(balanceId);
      Alert.alert('Success', 'Balance settled!');
      loadBalances();
    } catch (err) {
      console.error('Error settling balance:', err);
      Alert.alert('Error', 'Failed to settle balance');
    } finally {
      setSettlingId(null);
    }
  };

  const renderYouOweCard = ({ item }: { item: Balance }) => (
    <View
      style={[
        styles.balanceCard,
        {
          backgroundColor: colors.surface,
          borderLeftColor: colors.error,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        {item.other_user?.avatar ? (
          <Image
            source={{ uri: item.other_user.avatar }}
            style={styles.avatar}
          />
        ) : (
          <View style={[styles.avatarPlaceholder, { backgroundColor: colors.accentLight }]}>
            <Text style={[styles.avatarInitial, { color: colors.text }]}>
              {item.other_user?.firstName?.[0] || '?'}
            </Text>
          </View>
        )}

        <View style={styles.cardInfo}>
          <Text style={[styles.cardName, { color: colors.text }]}>
            {item.other_user?.firstName || item.other_user?.username || 'Unknown'}
          </Text>
          <Text style={[styles.cardDetail, { color: colors.textSecondary }]}>
            You owe this person
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.cardFooter,
          { borderTopColor: colors.border },
        ]}
      >
        <Text style={[styles.amountOwed, { color: colors.error }]}>
          ${Math.abs(item.amount).toFixed(2)}
        </Text>
        <TouchableOpacity
          style={[styles.settleButton, { backgroundColor: colors.primary }]}
          onPress={() => handleSettleBalance(item.id)}
          disabled={settlingId === item.id}
        >
          {settlingId === item.id ? (
            <ActivityIndicator size="small" color={colors.surface} />
          ) : (
            <Text style={[styles.settleButtonText, { color: colors.surface }]}>
              Settle
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderOwedToYouCard = ({ item }: { item: Balance }) => (
    <View
      style={[
        styles.balanceCard,
        styles.balanceCardPositive,
        {
          backgroundColor: colors.surface,
          borderLeftColor: colors.success,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        {item.other_user?.avatar ? (
          <Image
            source={{ uri: item.other_user.avatar }}
            style={styles.avatar}
          />
        ) : (
          <View style={[styles.avatarPlaceholder, { backgroundColor: colors.accentLight }]}>
            <Text style={[styles.avatarInitial, { color: colors.text }]}>
              {item.other_user?.firstName?.[0] || '?'}
            </Text>
          </View>
        )}

        <View style={styles.cardInfo}>
          <Text style={[styles.cardName, { color: colors.text }]}>
            {item.other_user?.firstName || item.other_user?.username || 'Unknown'}
          </Text>
          <Text style={[styles.cardDetail, { color: colors.textSecondary }]}>
            This person owes you
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.cardFooter,
          { borderTopColor: colors.border },
        ]}
      >
        <Text style={[styles.amountOwedToYou, { color: colors.success }]}>
          ${item.amount.toFixed(2)}
        </Text>
        <TouchableOpacity
          style={[styles.settleButton, { backgroundColor: colors.primary }]}
          onPress={() => handleSettleBalance(item.id)}
          disabled={settlingId === item.id}
        >
          {settlingId === item.id ? (
            <ActivityIndicator size="small" color={colors.surface} />
          ) : (
            <Text style={[styles.settleButtonText, { color: colors.surface }]}>
              Mark Settled
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const youOwe = summary?.you_owe || [];
  const owedToYou = summary?.owed_to_you || [];
  const netBalance = summary?.net_balance || 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Balances</Text>
        </View>

        {/* Net Balance Summary */}
        {(youOwe.length > 0 || owedToYou.length > 0) && (
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor:
                  netBalance > 0
                    ? colors.accentLight
                    : netBalance < 0
                      ? 'rgba(239, 68, 68, 0.1)'
                      : colors.accentLight,
              },
            ]}
          >
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              {netBalance > 0
                ? 'You are owed'
                : netBalance < 0
                  ? 'You owe'
                  : 'All settled'}
            </Text>
            <Text style={[styles.summaryAmount, { color: colors.primary }]}>
              ${Math.abs(netBalance).toFixed(2)}
            </Text>
          </View>
        )}

        {/* You Owe Section */}
        {youOwe.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                <WalletIcon size={20} color={colors.text} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>You Owe</Text>
              </View>
              <Text style={[styles.sectionAmount, { color: colors.primary }]}>
                ${youOwe.reduce((sum, b) => sum + Math.abs(b.amount), 0).toFixed(2)}
              </Text>
            </View>
            <FlatList
              data={youOwe}
              renderItem={renderYouOweCard}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              style={styles.list}
            />
          </View>
        )}

        {/* Owed to You Section */}
        {owedToYou.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                <SparkleIcon size={20} color={colors.text} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Owed to You
                </Text>
              </View>
              <Text style={[styles.sectionAmount, { color: colors.primary }]}>
                ${owedToYou.reduce((sum, b) => sum + b.amount, 0).toFixed(2)}
              </Text>
            </View>
            <FlatList
              data={owedToYou}
              renderItem={renderOwedToYouCard}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              style={styles.list}
            />
          </View>
        )}

        {/* Empty State */}
        {youOwe.length === 0 && owedToYou.length === 0 && (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <SparkleIcon size={56} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>All Settled!</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              No outstanding balances. You're all square!
            </Text>
          </View>
        )}

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: 32,
    fontFamily: Fonts.outfit.bold,
  },
  summaryCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    ...Shadows.md,
  },
  summaryLabel: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    marginBottom: Spacing.sm,
  },
  summaryAmount: {
    fontSize: 36,
    fontFamily: Fonts.outfit.bold,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: Fonts.outfit.semiBold,
  },
  sectionAmount: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
  list: {
    marginBottom: Spacing.lg,
  },
  balanceCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderLeftWidth: 4,
    ...Shadows.sm,
  },
  balanceCardPositive: {},
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: Spacing.md,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  avatarInitial: {
    fontSize: 16,
    fontFamily: Fonts.outfit.bold,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.xs,
  },
  cardDetail: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  amountOwed: {
    fontSize: 18,
    fontFamily: Fonts.outfit.bold,
  },
  amountOwedToYou: {
    fontSize: 18,
    fontFamily: Fonts.outfit.bold,
  },
  settleButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  settleButtonText: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    minHeight: 300,
  },
  emptyIconContainer: {
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    textAlign: 'center',
  },
});
