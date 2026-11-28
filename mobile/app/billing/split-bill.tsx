import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  FlatList,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { billingService } from '../../services/billing';
import { ReceiptItem } from '../../types/billing';
import {
  FoodPlateIcon,
  GiftIcon,
  CheckCircleIcon,
} from '../../components/ui/Icons';

// Mock friends list
const MOCK_FRIENDS = [
  {
    id: 'user1',
    username: 'Alex',
    firstName: 'Alex',
    avatar: undefined,
  },
  {
    id: 'user2',
    username: 'Jordan',
    firstName: 'Jordan',
    avatar: undefined,
  },
  {
    id: 'user3',
    username: 'Casey',
    firstName: 'Casey',
    avatar: undefined,
  },
];

type SplitMode = 'equal' | 'by_item' | 'single_payer' | 'treat';

export default function SplitBillScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    items?: string;
    subtotal?: string;
    tax?: string;
    tip?: string;
    total?: string;
    outingId?: string;
  }>();

  const [mode, setMode] = useState<SplitMode>('equal');
  const [selectedPayer, setSelectedPayer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [splits, setSplits] = useState<{ userId: string; amount: number }[]>([]);

  // Parse params
  const items: ReceiptItem[] = params.items ? JSON.parse(params.items) : [];
  const subtotal = parseFloat(params.subtotal || '0');
  const tax = parseFloat(params.tax || '0');
  const tip = parseFloat(params.tip || '0');
  const total = parseFloat(params.total || '0');

  const participants = MOCK_FRIENDS; // In production, get from API based on outing

  const handleSplitEqual = () => {
    setMode('equal');
    const amountPerPerson = total / (participants.length + 1); // +1 for current user
    const newSplits = participants.map((p) => ({
      userId: p.id,
      amount: Math.round(amountPerPerson * 100) / 100,
    }));
    setSplits(newSplits);
  };

  const handleSplitByItem = () => {
    setMode('by_item');
    // Distribute items among participants
    const itemsPerPerson = Math.floor(items.length / (participants.length + 1));
    const newSplits: { [key: string]: number } = {};

    participants.forEach((p) => {
      newSplits[p.id] = 0;
    });

    items.forEach((item, index) => {
      const personIndex = index % participants.length;
      newSplits[participants[personIndex].id] += item.total_price;
    });

    setSplits(
      Object.entries(newSplits).map(([userId, amount]) => ({
        userId,
        amount: Math.round(amount * 100) / 100,
      }))
    );
  };

  const handleSinglePayer = (userId: string) => {
    setMode('single_payer');
    setSelectedPayer(userId);

    // Everyone else owes the selected payer
    const newSplits = participants
      .filter((p) => p.id !== userId)
      .map((p) => ({
        userId: p.id,
        amount: Math.round((total / (participants.length + 1)) * 100) / 100,
      }));

    setSplits(newSplits);
  };

  const handleTreat = (userId: string) => {
    setMode('treat');
    setSelectedPayer(userId);

    // Payer covers everything
    setSplits(
      participants.map((p) => ({
        userId: p.id,
        amount: 0,
      }))
    );
  };

  const handleConfirmSplit = async () => {
    if (splits.length === 0) {
      Alert.alert('Error', 'Please select a split mode');
      return;
    }

    try {
      setLoading(true);

      // In production, create the bill split via API
      // For now, show success message
      Alert.alert('Success', 'Bill split created!', [
        {
          text: 'OK',
          onPress: () => {
            router.replace('/billing/balances');
          },
        },
      ]);
    } catch (error) {
      console.error('Error creating bill split:', error);
      Alert.alert('Error', 'Failed to split bill');
    } finally {
      setLoading(false);
    }
  };

  const renderModeButton = (modeType: SplitMode, label: string, icon: React.ReactNode) => (
    <TouchableOpacity
      style={[
        styles.modeButton,
        { borderColor: colors.border },
        mode === modeType && [
          styles.modeButtonActive,
          { borderColor: colors.primary, backgroundColor: colors.primaryLight },
        ],
      ]}
      onPress={() =>
        modeType === 'equal'
          ? handleSplitEqual()
          : modeType === 'by_item'
            ? handleSplitByItem()
            : null
      }
      activeOpacity={0.7}
    >
      <View style={styles.modeButtonIcon}>{icon}</View>
      <Text
        style={[
          styles.modeButtonText,
          { color: colors.textSecondary },
          mode === modeType && { color: colors.primary },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderSplitEntry = ({ item }: { item: { userId: string; amount: number } }) => {
    const participant = participants.find((p) => p.id === item.userId);
    if (!participant) return null;

    return (
      <View style={styles.splitEntry}>
        <View style={styles.entryAvatar}>
          {participant.avatar ? (
            <Image source={{ uri: participant.avatar }} style={styles.entryImage} />
          ) : (
            <View style={[styles.entryImagePlaceholder, { backgroundColor: colors.accentLight }]}>
              <Text style={[styles.entryInitial, { color: colors.text }]}>
                {participant.firstName?.[0] || '?'}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.entryInfo}>
          <Text style={[styles.entryName, { color: colors.text }]}>
            {participant.firstName}
          </Text>
          <Text style={[styles.entryStatus, { color: colors.textSecondary }]}>
            {mode === 'treat'
              ? 'Free!'
              : `Owes $${item.amount.toFixed(2)}`}
          </Text>
        </View>
      </View>
    );
  };

  const yourShare = total / (participants.length + 1);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={[styles.backButton, { color: colors.primary }]}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>Split Bill</Text>
        </View>

        {/* Total Display */}
        <View style={[styles.totalSection, { backgroundColor: colors.primary }]}>
          <Text style={[styles.totalLabel, { color: colors.surface }]}>Total Amount</Text>
          <Text style={[styles.totalAmount, { color: colors.surface }]}>
            ${total.toFixed(2)}
          </Text>
          <Text style={[styles.yourShare, { color: colors.surface }]}>
            Your share: ${yourShare.toFixed(2)}
          </Text>
        </View>

        {/* Split Mode Selector */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>How to Split?</Text>
          <View style={styles.modeGrid}>
            {renderModeButton('equal', 'Equal', <FoodPlateIcon size={24} color={colors.text} />)}
            {renderModeButton('by_item', 'By Item', (
              <ReceiptIcon size={24} color={colors.text} />
            ))}
            <TouchableOpacity
              style={[
                styles.modeButton,
                { borderColor: colors.border },
                mode === 'single_payer' && [
                  styles.modeButtonActive,
                  { borderColor: colors.primary, backgroundColor: colors.primaryLight },
                ],
              ]}
              onPress={() => setMode('single_payer')}
              activeOpacity={0.7}
            >
              <View style={styles.modeButtonIcon}>
                <CreditCardIcon size={24} color={colors.text} />
              </View>
              <Text
                style={[
                  styles.modeButtonText,
                  { color: colors.textSecondary },
                  mode === 'single_payer' && { color: colors.primary },
                ]}
              >
                Single Payer
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeButton,
                { borderColor: colors.border },
                mode === 'treat' && [
                  styles.modeButtonActive,
                  { borderColor: colors.primary, backgroundColor: colors.primaryLight },
                ],
              ]}
              onPress={() => setMode('treat')}
              activeOpacity={0.7}
            >
              <View style={styles.modeButtonIcon}>
                <GiftIcon size={24} color={colors.text} />
              </View>
              <Text
                style={[
                  styles.modeButtonText,
                  { color: colors.textSecondary },
                  mode === 'treat' && { color: colors.primary },
                ]}
              >
                Treat
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mode Details */}
        {mode === 'equal' && (
          <View style={[styles.modeDetails, { backgroundColor: colors.accentLight }]}>
            <Text style={[styles.modeDetailsTitle, { color: colors.text }]}>
              Split Equally
            </Text>
            <Text style={[styles.modeDetailsText, { color: colors.textSecondary }]}>
              ${total.toFixed(2)} ÷ {participants.length + 1} people = ${yourShare.toFixed(2)}/person
            </Text>
          </View>
        )}

        {mode === 'by_item' && (
          <View style={[styles.modeDetails, { backgroundColor: colors.accentLight }]}>
            <Text style={[styles.modeDetailsTitle, { color: colors.text }]}>
              Split by Items
            </Text>
            <Text style={[styles.modeDetailsText, { color: colors.textSecondary }]}>
              Items are distributed among {participants.length + 1} people
            </Text>
          </View>
        )}

        {mode === 'single_payer' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Who paid?</Text>
            <View
              style={[
                styles.payerOptions,
                { backgroundColor: colors.surface },
              ]}
            >
              {participants.map((participant) => (
                <TouchableOpacity
                  key={participant.id}
                  style={[
                    styles.payerOption,
                    { borderBottomColor: colors.border },
                    selectedPayer === participant.id && [
                      styles.payerOptionSelected,
                      { backgroundColor: colors.accentLight },
                    ],
                  ]}
                  onPress={() => handleSinglePayer(participant.id)}
                >
                  <View style={[styles.payerAvatar, { backgroundColor: colors.accentLight }]}>
                    <Text style={[styles.payerInitial, { color: colors.text }]}>
                      {participant.firstName?.[0] || '?'}
                    </Text>
                  </View>
                  <Text style={[styles.payerName, { color: colors.text }]}>
                    {participant.firstName}
                  </Text>
                  {selectedPayer === participant.id && (
                    <CheckCircleIcon size={20} color={colors.success} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {mode === 'treat' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Who's treating?</Text>
            <View
              style={[
                styles.payerOptions,
                { backgroundColor: colors.surface },
              ]}
            >
              {participants.map((participant) => (
                <TouchableOpacity
                  key={participant.id}
                  style={[
                    styles.payerOption,
                    { borderBottomColor: colors.border },
                    selectedPayer === participant.id && [
                      styles.payerOptionSelected,
                      { backgroundColor: colors.accentLight },
                    ],
                  ]}
                  onPress={() => handleTreat(participant.id)}
                >
                  <View style={[styles.payerAvatar, { backgroundColor: colors.accentLight }]}>
                    <Text style={[styles.payerInitial, { color: colors.text }]}>
                      {participant.firstName?.[0] || '?'}
                    </Text>
                  </View>
                  <Text style={[styles.payerName, { color: colors.text }]}>
                    {participant.firstName}
                  </Text>
                  {selectedPayer === participant.id && (
                    <CheckCircleIcon size={20} color={colors.success} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Splits Summary */}
        {splits.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {mode === 'treat' ? 'All set!' : 'Summary'}
            </Text>
            <FlatList
              data={splits}
              renderItem={renderSplitEntry}
              keyExtractor={(item) => item.userId}
              scrollEnabled={false}
              style={[styles.splitsList, { backgroundColor: colors.surface }]}
            />
          </View>
        )}

        <View style={{ height: Spacing.xl }} />
      </ScrollView>

      {/* Split Button */}
      {splits.length > 0 && (
        <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <TouchableOpacity
            style={[
              styles.splitButton,
              { backgroundColor: colors.success },
              loading && styles.splitButtonDisabled,
            ]}
            onPress={handleConfirmSplit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <>
                <View style={{ marginRight: Spacing.sm }}>
                  <CheckCircleIcon size={16} color={colors.surface} />
                </View>
                <Text style={[styles.splitButtonText, { color: colors.surface }]}>
                  Confirm Split
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// Custom Receipt Icon
const ReceiptIcon = ({ size, color }: { size: number; color: string }) => (
  <View
    style={{
      width: size,
      height: size,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: color,
      borderRadius: 4,
    }}
  >
    <Text style={{ fontSize: size * 0.5, color }}>📋</Text>
  </View>
);

// Custom Credit Card Icon
const CreditCardIcon = ({ size, color }: { size: number; color: string }) => (
  <View
    style={{
      width: size,
      height: size * 0.6,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: color,
      borderRadius: 4,
      paddingHorizontal: 4,
    }}
  >
    <View style={{ width: '100%', height: 2, backgroundColor: color, marginTop: 2 }} />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  backButton: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontFamily: Fonts.outfit.bold,
  },
  totalSection: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  totalLabel: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    opacity: 0.9,
    marginBottom: Spacing.sm,
  },
  totalAmount: {
    fontSize: 44,
    fontFamily: Fonts.outfit.bold,
    marginBottom: Spacing.sm,
  },
  yourShare: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
    opacity: 0.85,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.md,
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  modeButton: {
    flex: 1,
    minWidth: '45%',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    ...Shadows.sm,
  },
  modeButtonActive: {
    borderWidth: 2,
  },
  modeButtonIcon: {
    marginBottom: Spacing.sm,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeButtonText: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
    textAlign: 'center',
  },
  modeDetails: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  modeDetailsTitle: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.sm,
  },
  modeDetailsText: {
    fontSize: 13,
    fontFamily: Fonts.dmSans.regular,
  },
  payerOptions: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  payerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  payerOptionSelected: {},
  payerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  payerInitial: {
    fontSize: 16,
    fontFamily: Fonts.outfit.bold,
  },
  payerName: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
  splitsList: {
    borderRadius: BorderRadius.lg,
    ...Shadows.sm,
  },
  splitEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  entryAvatar: {
    marginRight: Spacing.md,
  },
  entryImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  entryImagePlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  entryInitial: {
    fontSize: 14,
    fontFamily: Fonts.outfit.bold,
  },
  entryInfo: {
    flex: 1,
  },
  entryName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.xs,
  },
  entryStatus: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
  },
  splitButton: {
    flexDirection: 'row',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.md,
  },
  splitButtonDisabled: {
    opacity: 0.6,
  },
  splitButtonText: {
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
  },
});
