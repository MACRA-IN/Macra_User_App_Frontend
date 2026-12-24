import React from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows, spacing } from '../../theme';
import AppIcon from '../common/AppIcon';
import AppText from '../common/AppText';
import { formatRupees } from '../../utils/price';

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export default function OrderSummarySheet({
  order,
  tracking,
  paymentSummary,
  visible,
  onOpen,
  onClose,
  showCollapsedBar = true,
}) {
  const insets = useSafeAreaInsets();
  const items = Array.isArray(order?.items) ? order.items : [];
  const itemCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  const firstThumb = items[0]?.imageUrl || items[0]?.product?.imageUrl || null;
  const displayId = order?.displayCode || order?.id || '';
  // Exact server amounts (paise precision), so the rows add up to the total shown.
  const totalAmount = num(order?.totalAmount ?? order?.total);
  const subtotal = num(order?.subtotalAmount ?? order?.subtotal ?? totalAmount);
  const tax = num(order?.taxAmount ?? order?.taxes);
  const packaging = num(order?.packagingFee);
  const discount = num(order?.discountAmount ?? order?.discount);
  const deliveryFee = num(order?.deliveryFee);
  const createdTime = order?.createdAt
    ? new Date(order.createdAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  return (
    <>
      {showCollapsedBar && (
        <View
          style={[
            styles.collapsedFooter,
            { paddingBottom: Math.max(insets.bottom + 8, 14) },
          ]}
        >
          <Pressable
            onPress={onOpen}
            style={({ pressed }) => [styles.collapsedBar, pressed && { opacity: 0.9 }]}
            accessibilityLabel="Open Order Summary"
          >
            <View style={styles.collapsedHandle} />
            <View style={styles.collapsedRow}>
              <View style={styles.collapsedLeft}>
                {firstThumb ? (
                  <Image source={{ uri: firstThumb }} style={styles.collapsedThumb} />
                ) : (
                  <View style={styles.collapsedIconBox}>
                    <AppIcon name="shopping-bag" size={16} color={colors.primary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <AppText variant="bodySmall" weight="heavy" color="#111827">
                    {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
                  </AppText>
                  <AppText variant="caption" color="#64748B" numberOfLines={1}>
                    {formatRupees(totalAmount)} · {paymentSummary}
                  </AppText>
                </View>
              </View>
              <View style={styles.chevronCircle}>
                <AppIcon name="chevron-up" size={16} color={colors.primary} />
              </View>
            </View>
          </Pressable>
        </View>
      )}

      <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <View
            style={[
              styles.sheetCard,
              { paddingBottom: Math.max(insets.bottom + 16, 24) },
            ]}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <AppText variant="h3" weight="heavy" color="#111827">
                  Order Summary
                </AppText>
                <AppText variant="caption" color="#64748B">
                  #{displayId} {createdTime ? `· ${createdTime}` : ''}
                </AppText>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                <AppIcon name="x" size={18} color="#475569" />
              </Pressable>
            </View>

            <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
              {/* Dishes */}
              <AppText variant="tiny" weight="heavy" color="#64748B" style={styles.sectionLabel}>
                ORDERED DISHES
              </AppText>
              <View style={styles.cardBlock}>
                {items.map((item, index) => {
                  const thumb = item.imageUrl || item.product?.imageUrl || null;
                  const custList =
                    item.customizations || item.itemSnapshot?.customizations || [];
                  const custText = custList
                    .map((c) => c.optionName || c.name)
                    .filter(Boolean)
                    .join(', ');
                  const lineTotal =
                    item.totalPrice ??
                    item.lineTotal ??
                    (Number(item.unitPrice || item.price || 0) * (Number(item.quantity) || 1));
                  return (
                    <View
                      key={item.id || `${item.productId || 'item'}-${index}`}
                      style={[styles.itemRow, index > 0 && styles.itemDivider]}
                    >
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={styles.itemThumb} />
                      ) : (
                        <View style={styles.itemThumbFallback}>
                          <AppIcon name="utensils" size={14} color={colors.primary} />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <AppText variant="bodySmall" weight="bold" color="#111827">
                          {item.quantity || 1} × {item.name || item.product?.name || 'Meal'}
                        </AppText>
                        {custText ? (
                          <AppText variant="tiny" color="#64748B" style={{ marginTop: 2 }}>
                            {custText}
                          </AppText>
                        ) : null}
                      </View>
                      <AppText variant="bodySmall" weight="bold" color="#111827">
                        ₹{Math.round(Number(lineTotal) || 0)}
                      </AppText>
                    </View>
                  );
                })}
              </View>

              {/* Price breakdown */}
              <AppText variant="tiny" weight="heavy" color="#64748B" style={styles.sectionLabel}>
                BILL DETAILS
              </AppText>
              <View style={styles.cardBlock}>
                <View style={styles.billRow}>
                  <AppText variant="caption" color="#475569">Item Subtotal</AppText>
                  <AppText variant="caption" weight="bold" color="#111827">{formatRupees(subtotal)}</AppText>
                </View>
                <View style={styles.billRow}>
                  <AppText variant="caption" color="#475569">Delivery Charges</AppText>
                  <AppText variant="caption" weight="bold" color={deliveryFee > 0 ? '#111827' : '#059669'}>
                    {deliveryFee > 0 ? formatRupees(deliveryFee) : 'FREE'}
                  </AppText>
                </View>
                {packaging > 0 && (
                  <View style={styles.billRow}>
                    <AppText variant="caption" color="#475569">Packaging</AppText>
                    <AppText variant="caption" weight="bold" color="#111827">{formatRupees(packaging)}</AppText>
                  </View>
                )}
                {tax > 0 && (
                  <View style={styles.billRow}>
                    <AppText variant="caption" color="#475569">Taxes</AppText>
                    <AppText variant="caption" weight="bold" color="#111827">{formatRupees(tax)}</AppText>
                  </View>
                )}
                {discount > 0 && (
                  <View style={styles.billRow}>
                    <AppText variant="caption" color="#059669">Discount Applied</AppText>
                    <AppText variant="caption" weight="bold" color="#059669">-{formatRupees(discount)}</AppText>
                  </View>
                )}
                <View style={[styles.billRow, styles.billTotalRow]}>
                  <AppText variant="body" weight="heavy" color="#111827">Total</AppText>
                  <AppText variant="body" weight="heavy" color={colors.primary}>{formatRupees(totalAmount)}</AppText>
                </View>
                <View style={styles.paymentRow}>
                  <AppIcon name="credit-card" size={14} color={colors.primary} />
                  <AppText variant="caption" weight="bold" color="#334155" style={{ marginLeft: 6 }}>
                    {paymentSummary}
                  </AppText>
                </View>
              </View>

              {/* Delivery address */}
              {order?.deliveryAddress ? (
                <>
                  <AppText variant="tiny" weight="heavy" color="#64748B" style={styles.sectionLabel}>
                    DELIVERY ADDRESS
                  </AppText>
                  <View style={styles.cardBlock}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                      <AppIcon name="map-pin" size={15} color={colors.primary} style={{ marginTop: 2 }} />
                      <AppText variant="caption" color="#334155" style={{ flex: 1 }}>
                        {order.deliveryAddress}
                      </AppText>
                    </View>
                  </View>
                </>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  collapsedFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#ECEEF2',
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    ...shadows.elevated,
  },
  collapsedBar: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  collapsedHandle: {
    width: 34,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 8,
  },
  collapsedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  collapsedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  collapsedThumb: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  collapsedIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingTop: 10,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScroll: {
    maxHeight: 520,
  },
  sectionLabel: {
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 6,
  },
  cardBlock: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  itemDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  itemThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  itemThumbFallback: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  billTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginTop: 6,
    paddingTop: 8,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
});
