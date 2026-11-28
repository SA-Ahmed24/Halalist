import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  TextInput,
  Alert,
  ScrollView,
  Image,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Spacing, Fonts, BorderRadius, Shadows } from '../../constants/theme';
import { billingService } from '../../services/billing';
import { ReceiptItem } from '../../types/billing';
import { WalletIcon } from '../../components/ui/Icons';

export default function ScanReceiptScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { outingId } = useLocalSearchParams<{ outingId?: string }>();
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [items, setItems] = useState<(ReceiptItem & { editing?: boolean })[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [tax, setTax] = useState(0);
  const [tip, setTip] = useState(0);
  const [loading, setLoading] = useState(false);
  const [processingOCR, setProcessingOCR] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        setReceiptImage(imageUri);
        await processReceiptOCR(imageUri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handlePickFromLibrary = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        setReceiptImage(imageUri);
        await processReceiptOCR(imageUri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const processReceiptOCR = async (imageUri: string) => {
    try {
      setProcessingOCR(true);

      // Mock OCR processing - in production, send image to API
      // For now, we'll use mock data
      setTimeout(() => {
        const mockItems: ReceiptItem[] = [
          {
            id: '1',
            receipt_id: '',
            name: 'Biryani',
            quantity: 2,
            unit_price: 12.99,
            total_price: 25.98,
          },
          {
            id: '2',
            receipt_id: '',
            name: 'Naan',
            quantity: 1,
            unit_price: 3.99,
            total_price: 3.99,
          },
          {
            id: '3',
            receipt_id: '',
            name: 'Lassi',
            quantity: 2,
            unit_price: 4.99,
            total_price: 9.98,
          },
        ];

        setItems(mockItems);
        setSubtotal(mockItems.reduce((sum, item) => sum + item.total_price, 0));
        setTax(mockItems.reduce((sum, item) => sum + item.total_price, 0) * 0.08);
        setProcessingOCR(false);
      }, 1500);
    } catch (error) {
      console.error('Error processing OCR:', error);
      setProcessingOCR(false);
    }
  };

  const handleAddItem = () => {
    if (!newItemName.trim() || !newItemPrice.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const price = parseFloat(newItemPrice);
    const qty = parseInt(newItemQty) || 1;
    const totalPrice = price * qty;

    const newItem: ReceiptItem = {
      id: String(Date.now()),
      receipt_id: '',
      name: newItemName.trim(),
      quantity: qty,
      unit_price: price,
      total_price: totalPrice,
    };

    setItems([...items, newItem]);
    setSubtotal(subtotal + totalPrice);
    setNewItemName('');
    setNewItemPrice('');
    setNewItemQty('1');
    setShowAddItem(false);
  };

  const handleRemoveItem = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (item) {
      setItems(items.filter((i) => i.id !== itemId));
      setSubtotal(subtotal - item.total_price);
    }
  };

  const handleUpdateItem = (itemId: string, updates: Partial<ReceiptItem>) => {
    const itemIndex = items.findIndex((i) => i.id === itemId);
    if (itemIndex >= 0) {
      const oldItem = items[itemIndex];
      const newItem = { ...oldItem, ...updates };

      if (updates.quantity || updates.unit_price) {
        newItem.total_price = newItem.quantity * newItem.unit_price;
        const priceDiff = newItem.total_price - oldItem.total_price;
        setSubtotal(subtotal + priceDiff);
      }

      const newItems = [...items];
      newItems[itemIndex] = newItem;
      setItems(newItems);
    }
  };

  const total = subtotal + tax + tip;

  const handleSplitBill = async () => {
    if (items.length === 0) {
      Alert.alert('Error', 'Please add items to the receipt');
      return;
    }

    try {
      setLoading(true);

      // Save receipt and navigate to split bill screen
      router.push({
        pathname: '/billing/split-bill',
        params: {
          items: JSON.stringify(items),
          subtotal: subtotal.toString(),
          tax: tax.toString(),
          tip: tip.toString(),
          total: total.toString(),
          outingId: outingId || '',
        },
      });
    } catch (error) {
      console.error('Error processing receipt:', error);
      Alert.alert('Error', 'Failed to process receipt');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: ReceiptItem & { editing?: boolean } }) => (
    <View
      style={[
        styles.itemCard,
        { backgroundColor: colors.surface },
      ]}
    >
      <View style={styles.itemDetails}>
        <Text style={[styles.itemName, { color: colors.text }]}>{item.name}</Text>
        <View style={styles.itemMeta}>
          <Text style={[styles.itemQty, { color: colors.textSecondary }]}>
            Qty: {item.quantity}
          </Text>
          <Text style={[styles.itemPrice, { color: colors.textSecondary }]}>
            ${item.unit_price.toFixed(2)}
          </Text>
        </View>
      </View>
      <View style={styles.itemActions}>
        <Text style={[styles.itemTotal, { color: colors.primary }]}>
          ${item.total_price.toFixed(2)}
        </Text>
        <TouchableOpacity
          style={[styles.removeButton, { backgroundColor: colors.error }]}
          onPress={() => handleRemoveItem(item.id)}
        >
          <Text style={[styles.removeButtonText, { color: colors.surface }]}>×</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (!receiptImage) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={[styles.backButton, { color: colors.primary }]}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>Scan Receipt</Text>
        </View>

        <View style={styles.emptyState}>
          <View style={styles.emptyIconContainer}>
            <CameraIcon size={64} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Add Receipt</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Take a photo or upload an image of your receipt
          </Text>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[
                styles.actionButton,
                { backgroundColor: colors.surface },
              ]}
              onPress={handlePickImage}
            >
              <View style={styles.actionButtonIcon}>
                <CameraIcon size={32} color={colors.primary} />
              </View>
              <Text style={[styles.actionButtonText, { color: colors.text }]}>
                Take Photo
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionButton,
                { backgroundColor: colors.surface },
              ]}
              onPress={handlePickFromLibrary}
            >
              <View style={styles.actionButtonIcon}>
                <GalleryIcon size={32} color={colors.primary} />
              </View>
              <Text style={[styles.actionButtonText, { color: colors.text }]}>
                Upload Photo
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={[styles.backButton, { color: colors.primary }]}>‹ Back</Text>
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.text }]}>Scan Receipt</Text>
          </View>

          {/* Receipt Image */}
          {receiptImage && (
            <View style={styles.imageSection}>
              <Image
                source={{ uri: receiptImage }}
                style={styles.receiptImage}
              />
              <TouchableOpacity
                style={[
                  styles.changeImageButton,
                  { backgroundColor: colors.primaryLight },
                ]}
                onPress={() => setReceiptImage(null)}
              >
                <CameraIcon size={14} color={colors.text} />
                <Text style={[styles.changeImageText, { color: colors.text }]}>
                  Change Photo
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Processing Indicator */}
          {processingOCR && (
            <View
              style={[
                styles.processingBanner,
                { backgroundColor: colors.accentLight },
              ]}
            >
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.processingText, { color: colors.text }]}>
                Processing receipt...
              </Text>
            </View>
          )}

          {/* Items Section */}
          {!processingOCR && items.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Items</Text>
                <TouchableOpacity onPress={() => setShowAddItem(true)}>
                  <Text style={[styles.addButton, { color: colors.primary }]}>
                    + Add Item
                  </Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={items}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
              />
            </View>
          )}

          {/* Totals Section */}
          {!processingOCR && items.length > 0 && (
            <View style={styles.section}>
              <View
                style={[
                  styles.totalsCard,
                  { backgroundColor: colors.surface },
                ]}
              >
                <View
                  style={[
                    styles.totalRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                    Subtotal
                  </Text>
                  <Text style={[styles.totalAmount, { color: colors.text }]}>
                    ${subtotal.toFixed(2)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.totalRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                    Tax (8%)
                  </Text>
                  <TextInput
                    style={[
                      styles.taxInput,
                      { borderColor: colors.border, color: colors.text },
                    ]}
                    value={tax.toFixed(2)}
                    onChangeText={(val) => setTax(parseFloat(val) || 0)}
                    keyboardType="decimal-pad"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>

                <View
                  style={[
                    styles.totalRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                    Tip
                  </Text>
                  <TextInput
                    style={[
                      styles.taxInput,
                      { borderColor: colors.border, color: colors.text },
                    ]}
                    value={tip.toFixed(2)}
                    onChangeText={(val) => setTip(parseFloat(val) || 0)}
                    keyboardType="decimal-pad"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>

                <View style={[styles.totalRow, styles.totalRowBold]}>
                  <Text style={[styles.totalLabelBold, { color: colors.text }]}>
                    Total
                  </Text>
                  <Text style={[styles.totalAmountBold, { color: colors.primary }]}>
                    ${total.toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <View style={{ height: Spacing.xl }} />
        </ScrollView>

        {/* Split Bill Button */}
        {!processingOCR && items.length > 0 && (
          <View
            style={[
              styles.footer,
              { borderTopColor: colors.border, backgroundColor: colors.background },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.splitButton,
                { backgroundColor: colors.primary },
                loading && styles.splitButtonDisabled,
              ]}
              onPress={handleSplitBill}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <>
                  <View style={{ marginRight: Spacing.sm }}>
                    <WalletIcon size={16} color={colors.surface} />
                  </View>
                  <Text style={[styles.splitButtonText, { color: colors.surface }]}>
                    Continue to Split Bill
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Add Item Modal */}
      <Modal visible={showAddItem} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.surface },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Item</Text>
              <TouchableOpacity onPress={() => setShowAddItem(false)}>
                <Text style={[styles.modalClose, { color: colors.textSecondary }]}>×</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <View style={styles.formField}>
                <Text style={[styles.formLabel, { color: colors.text }]}>Item Name</Text>
                <TextInput
                  style={[
                    styles.formInput,
                    {
                      borderColor: colors.border,
                      color: colors.text,
                      backgroundColor: colors.background,
                    },
                  ]}
                  placeholder="e.g., Biryani"
                  placeholderTextColor={colors.textSecondary}
                  value={newItemName}
                  onChangeText={setNewItemName}
                />
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formField, styles.formFieldHalf]}>
                  <Text style={[styles.formLabel, { color: colors.text }]}>Price</Text>
                  <TextInput
                    style={[
                      styles.formInput,
                      {
                        borderColor: colors.border,
                        color: colors.text,
                        backgroundColor: colors.background,
                      },
                    ]}
                    placeholder="0.00"
                    placeholderTextColor={colors.textSecondary}
                    value={newItemPrice}
                    onChangeText={setNewItemPrice}
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={[styles.formField, styles.formFieldHalf]}>
                  <Text style={[styles.formLabel, { color: colors.text }]}>Qty</Text>
                  <TextInput
                    style={[
                      styles.formInput,
                      {
                        borderColor: colors.border,
                        color: colors.text,
                        backgroundColor: colors.background,
                      },
                    ]}
                    placeholder="1"
                    placeholderTextColor={colors.textSecondary}
                    value={newItemQty}
                    onChangeText={setNewItemQty}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: colors.primary }]}
                onPress={handleAddItem}
              >
                <Text style={[styles.submitButtonText, { color: colors.surface }]}>
                  Add Item
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// Camera Icon Component
const CameraIcon = ({ size, color }: { size: number; color: string }) => (
  <View
    style={{
      width: size,
      height: size,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: Math.round(size / 4),
      borderWidth: 2,
      borderColor: color,
    }}
  >
    <View
      style={{
        width: Math.round(size * 0.4),
        height: Math.round(size * 0.3),
        borderRadius: Math.round(size * 0.05),
        borderWidth: 2,
        borderColor: color,
      }}
    />
  </View>
);

// Gallery Icon Component
const GalleryIcon = ({ size, color }: { size: number; color: string }) => (
  <View
    style={{
      width: size,
      height: size,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: Math.round(size / 6),
      borderWidth: 2,
      borderColor: color,
    }}
  >
    <View
      style={{
        width: Math.round(size * 0.25),
        height: Math.round(size * 0.25),
        borderRadius: Math.round(size * 0.05),
        backgroundColor: color,
        position: 'absolute',
        top: Math.round(size * 0.15),
        left: Math.round(size * 0.15),
      }}
    />
    <View
      style={{
        width: Math.round(size * 0.15),
        height: Math.round(size * 0.15),
        borderRadius: Math.round(size * 0.15),
        borderWidth: 2,
        borderColor: color,
        position: 'absolute',
        bottom: Math.round(size * 0.15),
        right: Math.round(size * 0.15),
      }}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  emptyIconContainer: {
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  actionButton: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    ...Shadows.md,
  },
  actionButtonIcon: {
    marginBottom: Spacing.sm,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 13,
    fontFamily: Fonts.outfit.semiBold,
  },
  imageSection: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  receiptImage: {
    width: '100%',
    height: 200,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  changeImageButton: {
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  changeImageText: {
    fontSize: 13,
    fontFamily: Fonts.outfit.semiBold,
  },
  processingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  processingText: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    marginLeft: Spacing.md,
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
    fontSize: 16,
    fontFamily: Fonts.outfit.semiBold,
  },
  addButton: {
    fontSize: 12,
    fontFamily: Fonts.outfit.semiBold,
  },
  itemCard: {
    flexDirection: 'row',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    justifyContent: 'space-between',
    alignItems: 'center',
    ...Shadows.sm,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.xs,
  },
  itemMeta: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  itemQty: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
  },
  itemPrice: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.regular,
  },
  itemActions: {
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  itemTotal: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  totalsCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  totalRowBold: {
    borderBottomWidth: 0,
    paddingTop: Spacing.md,
    marginTop: Spacing.md,
  },
  totalLabel: {
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },
  totalLabelBold: {
    fontSize: 16,
    fontFamily: Fonts.outfit.bold,
  },
  totalAmount: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
  totalAmountBold: {
    fontSize: 18,
    fontFamily: Fonts.outfit.bold,
  },
  taxInput: {
    width: 80,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
    textAlign: 'right',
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
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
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
  },
  modalClose: {
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 28,
  },
  modalForm: {
    gap: Spacing.lg,
  },
  formField: {
    marginBottom: Spacing.md,
  },
  formFieldHalf: {
    flex: 1,
  },
  formRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  formLabel: {
    fontSize: 13,
    fontFamily: Fonts.outfit.semiBold,
    marginBottom: Spacing.xs,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: 14,
    fontFamily: Fonts.dmSans.regular,
  },
  submitButton: {
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  submitButtonText: {
    fontSize: 14,
    fontFamily: Fonts.outfit.semiBold,
  },
});
