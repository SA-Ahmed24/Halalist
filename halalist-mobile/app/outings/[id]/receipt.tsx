/**
 * Receipt Screen
 * Upload receipt photo, show OCR processing, and review extracted items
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
  FlatList,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { colors } from '../../../utils/colors';
import { theme, spacing, borderRadius, fontSize, fontWeight } from '../../../utils/theme';
import { expensesService } from '../../../services/expenses';
import { Receipt, ReceiptItem } from '../../../types';

export default function ReceiptScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const outingId = Number(id);

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [ocrProcessing, setOcrProcessing] = useState(false);
  const [editingItems, setEditingItems] = useState(false);
  const [items, setItems] = useState<ReceiptItem[]>([]);

  useEffect(() => {
    loadReceipt();
  }, [outingId]);

  const loadReceipt = async () => {
    setLoading(true);
    try {
      const data = await expensesService.getReceipt(outingId);
      setReceipt(data);
      setItems(data.items || []);
    } catch (error) {
      // Receipt doesn't exist yet - this is fine for new outings
      console.log('No receipt yet for this outing');
    } finally {
      setLoading(false);
    }
  };

  const handleBackPress = () => {
    router.back();
  };

  const handlePickImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadReceipt(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image.');
    }
  };

  const handleTakePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission', 'Camera permission is required.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadReceipt(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo.');
    }
  };

  const uploadReceipt = async (imageUri: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setUploading(true);
    setOcrProcessing(true);

    try {
      const data = await expensesService.uploadReceipt(outingId, imageUri);
      setReceipt(data);
      setItems(data.items || []);
      Alert.alert('Success', 'Receipt uploaded and OCR processed!');
    } catch (error) {
      console.error('Error uploading receipt:', error);
      Alert.alert('Error', 'Failed to upload receipt.');
    } finally {
      setUploading(false);
      setOcrProcessing(false);
    }
  };

  const handleEditItem = (index: number, field: 'name' | 'price', value: string) => {
    const updatedItems = [...items];
    if (field === 'price') {
      updatedItems[index].price = parseFloat(value) || 0;
    } else {
      updatedItems[index].name = value;
    }
    setItems(updatedItems);
  };

  const handleSaveItems = async () => {
    if (!receipt) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);

    try {
      const updated = await expensesService.updateReceiptItems(receipt.id, {
        items: items.map(item => ({
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
      });
      setReceipt(updated);
      setEditingItems(false);
      Alert.alert('Success', 'Receipt items updated!');
    } catch (error) {
      console.error('Error updating receipt:', error);
      Alert.alert('Error', 'Failed to update receipt items.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = (index: number) => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems);
  };

  const handleProceedToSplit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!receipt) {
      Alert.alert('Error', 'Please upload a receipt first.');
      return;
    }
    router.push(`/outings/${outingId}/split?receiptId=${receipt.id}`);
  };

  const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;
  };

  if (loading && !receipt) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} activeOpacity={0.7}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Receipt</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Receipt Image Section */}
        {receipt?.image ? (
          <View style={styles.receiptImageContainer}>
            <Image
              source={{ uri: receipt.image }}
              style={styles.receiptImage}
              resizeMode="contain"
            />
          </View>
        ) : (
          <View style={styles.uploadPrompt}>
            <Text style={styles.uploadPromptIcon}>📷</Text>
            <Text style={styles.uploadPromptTitle}>No Receipt Yet</Text>
            <Text style={styles.uploadPromptText}>
              Upload a photo of your receipt to get started
            </Text>
          </View>
        )}

        {/* Upload Buttons */}
        <View style={styles.uploadSection}>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleTakePhoto}
            disabled={uploading}
            activeOpacity={0.8}
          >
            {uploading ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Text style={styles.uploadButtonIcon}>📸</Text>
                <Text style={styles.uploadButtonText}>Take Photo</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handlePickImage}
            disabled={uploading}
            activeOpacity={0.8}
          >
            {uploading ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Text style={styles.uploadButtonIcon}>🖼️</Text>
                <Text style={styles.uploadButtonText}>Choose Photo</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* OCR Processing Indicator */}
        {ocrProcessing && (
          <View style={styles.processingCard}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.processingText}>Processing receipt with OCR...</Text>
          </View>
        )}

        {/* Items Section */}
        {receipt && items.length > 0 && (
          <View style={styles.itemsSection}>
            <View style={styles.itemsHeader}>
              <Text style={styles.itemsTitle}>Items</Text>
              <TouchableOpacity
                onPress={() => setEditingItems(!editingItems)}
                activeOpacity={0.7}
              >
                <Text style={styles.editButton}>{editingItems ? 'Done' : 'Edit'}</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={items}
              renderItem={({ item, index }) => (
                <View
                  style={[
                    styles.itemCard,
                    editingItems && styles.itemCardEditing,
                  ]}
                >
                  {editingItems ? (
                    <>
                      <View style={styles.itemEditForm}>
                        <TextInput
                          style={styles.itemNameInput}
                          value={item.name}
                          onChangeText={(value) =>
                            handleEditItem(index, 'name', value)
                          }
                          placeholder="Item name"
                          placeholderTextColor={colors.textLight}
                        />
                        <View style={styles.itemPriceRow}>
                          <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
                          <TextInput
                            style={styles.itemPriceInput}
                            value={item.price.toString()}
                            onChangeText={(value) =>
                              handleEditItem(index, 'price', value)
                            }
                            placeholder="0.00"
                            keyboardType="decimal-pad"
                            placeholderTextColor={colors.textLight}
                          />
                        </View>
                      </View>
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteItem(index)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.deleteButtonText}>✕</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
                      </View>
                      <Text style={styles.itemPrice}>{formatCurrency(item.price)}</Text>
                    </>
                  )}
                </View>
              )}
              keyExtractor={(_, index) => index.toString()}
              scrollEnabled={false}
            />

            {/* Totals Section */}
            <View style={styles.totalsCard}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Subtotal</Text>
                <Text style={styles.totalValue}>
                  {formatCurrency(receipt.subtotal)}
                </Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Tax</Text>
                <Text style={styles.totalValue}>
                  {formatCurrency(receipt.tax)}
                </Text>
              </View>
              {receipt.tip !== undefined && receipt.tip > 0 && (
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Tip</Text>
                  <Text style={styles.totalValue}>
                    {formatCurrency(receipt.tip)}
                  </Text>
                </View>
              )}
              <View style={[styles.totalRow, styles.totalRowFinal]}>
                <Text style={styles.totalLabelFinal}>Total</Text>
                <Text style={styles.totalValueFinal}>
                  {formatCurrency(receipt.total)}
                </Text>
              </View>
            </View>

            {/* OCR Confidence */}
            <View style={styles.confidenceCard}>
              <Text style={styles.confidenceLabel}>
                OCR Confidence: {Math.round(receipt.ocr_confidence * 100)}%
              </Text>
              <Text style={styles.confidenceHint}>
                {receipt.ocr_confidence > 0.9
                  ? 'High confidence - items look accurate'
                  : receipt.ocr_confidence > 0.7
                  ? 'Medium confidence - review items carefully'
                  : 'Low confidence - please verify all items'}
              </Text>
            </View>

            {/* Save Changes Button (if editing) */}
            {editingItems && (
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleSaveItems}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.primaryButtonText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Proceed Button */}
        {receipt && items.length > 0 && !editingItems && (
          <TouchableOpacity
            style={styles.proceedButton}
            onPress={handleProceedToSplit}
            activeOpacity={0.8}
          >
            <Text style={styles.proceedButtonText}>Next: Split Bill</Text>
          </TouchableOpacity>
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
  receiptImageContainer: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: colors.white,
    height: 300,
  },
  receiptImage: {
    width: '100%',
    height: '100%',
  },
  uploadPrompt: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  uploadPromptIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  uploadPromptTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  uploadPromptText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  uploadSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  uploadButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadButtonIcon: {
    fontSize: fontSize.xxl,
    marginBottom: spacing.xs,
  },
  uploadButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  processingCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  processingText: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  itemsSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  itemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  itemsTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  editButton: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  itemCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCardEditing: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingVertical: spacing.lg,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  itemQty: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  itemPrice: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  itemEditForm: {
    width: '100%',
    marginBottom: spacing.md,
  },
  itemNameInput: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  itemPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemPriceInput: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-end',
  },
  deleteButtonText: {
    fontSize: fontSize.lg,
    color: colors.white,
    fontWeight: fontWeight.bold,
  },
  totalsCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  totalRowFinal: {
    borderBottomWidth: 0,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  totalLabel: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  totalLabelFinal: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  totalValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  totalValueFinal: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  confidenceCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  confidenceLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  confidenceHint: {
    fontSize: fontSize.sm,
    color: colors.primary,
    lineHeight: 18,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  primaryButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  proceedButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  proceedButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
});
