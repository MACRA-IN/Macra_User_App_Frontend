/**
 * Macra Food — Report an Issue / Order Support Screen
 * Matches reference design using Macra's pink & snow palette (#FF2B85, #FFFBFC, #FFCAE4).
 * - Order summary loaded dynamically from orderRepository
 * - Dropdown with 8 exact issue categories
 * - Affected items multi-select checkboxes (mandatory for item-related issues)
 * - Multiline description with validation & keyboard auto-scroll
 * - Optional photo attachments (Gallery / Camera via expo-image-picker)
 * - Submit issue to authenticated backend (/api/v1/support/tickets)
 * - Success modal with ticket number & "Back to order"
 * - Email support action (no live chat, no call support, no WhatsApp)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  Image,
  Alert,
  Linking,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { AppText, AppIcon } from '../components';
import orderRepository from '../repositories/orderRepository';
import supportRepository from '../repositories/supportRepository';
import useCustomerStore from '../store/useCustomerStore';

const PRIMARY_PINK = '#FF2B85';
const BG_SNOW = '#FFFBFC';
const PASTEL_PINK = '#FFCAE4';
const TEXT_DARK = '#1A0B14';
const TEXT_MUTED = '#6B5A63';
const BORDER_COLOR = '#E8DCE2';
const GREEN_BG = '#DCFCE7';
const GREEN_TEXT = '#15803D';

const ISSUE_CATEGORIES = [
  { id: 'Missing item', label: 'Missing item', itemRelated: true },
  { id: 'Incorrect item received', label: 'Incorrect item received', itemRelated: true },
  { id: 'Food quality issue', label: 'Food quality issue', itemRelated: true },
  { id: 'Damaged packaging', label: 'Damaged packaging', itemRelated: true },
  { id: 'Delivery issue', label: 'Delivery issue', itemRelated: false },
  { id: 'Payment issue', label: 'Payment issue', itemRelated: false },
  { id: 'Refund-related issue', label: 'Refund-related issue', itemRelated: false },
  { id: 'Other issue', label: 'Other issue', itemRelated: false },
];

const MAX_DESC_LENGTH = 1000;
const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

function formatOrderDate(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function statusBadgeStyle(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'DELIVERED') return { bg: GREEN_BG, fg: GREEN_TEXT, label: 'Delivered', icon: 'check' };
  if (s === 'CANCELLED' || s === 'PAYMENT_FAILED') {
    return { bg: '#FEE2E2', fg: '#DC2626', label: s === 'PAYMENT_FAILED' ? 'Payment Failed' : 'Cancelled', icon: 'x' };
  }
  return { bg: '#FFF0F6', fg: PRIMARY_PINK, label: s.replace(/_/g, ' ') || 'Confirmed', icon: 'clock' };
}

export default function ReportIssueScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const { isAuthenticated, authToken, customer } = useCustomerStore();

  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!isAuthenticated || !authToken || customer?.isGuest) {
        if (alive) setLoadingOrder(false);
        return;
      }
      try {
        setLoadingOrder(true);
        const res = await orderRepository.getOrderHistory();
        if (alive && res?.success && Array.isArray(res.orders) && res.orders.length > 0) {
          const found = params.orderId
            ? res.orders.find((o) => String(o.id) === String(params.orderId) || String(o.orderCode) === String(params.orderId))
            : res.orders[0];
          const chosen = found || res.orders[0];
          setOrder(chosen);
          // Pre-select the single item if order only has 1 item
          if (chosen?.items?.length === 1) {
            setSelectedItemIds([String(chosen.items[0].id || 0)]);
          }
        }
      } catch {
        // Keep null order — screen handles gracefully
      } finally {
        if (alive) setLoadingOrder(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [params.orderId, isAuthenticated, authToken]);

  const isItemRelated = Boolean(selectedCategory?.itemRelated);
  const orderItems = Array.isArray(order?.items) ? order.items : [];
  const firstItem = orderItems[0] || null;
  const heroImage = firstItem?.image || firstItem?.imageUrl || null;
  const displayCode = order?.displayCode || order?.orderCode || order?.id || '';
  const statusInfo = statusBadgeStyle(order?.status);

  const toggleItem = (idKey) => {
    setSelectedItemIds((prev) =>
      prev.includes(idKey) ? prev.filter((x) => x !== idKey) : [...prev, idKey]
    );
    setErrorMsg('');
  };

  const addPickedAsset = (asset) => {
    if (!asset?.uri) return;
    if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
      Alert.alert('File Too Large', 'Each photo must be smaller than 5 MB.');
      return;
    }
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert('Limit Reached', `You can attach up to ${MAX_PHOTOS} photos.`);
      return;
    }
    setPhotos((prev) => [...prev, { uri: asset.uri, name: asset.fileName || `photo_${Date.now()}.jpg` }]);
  };

  const handleAddPhotos = () => {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert('Limit Reached', `Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }
    if (Platform.OS === 'web') {
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.75,
        allowsMultipleSelection: false,
      })
        .then((res) => {
          if (!res.canceled && res.assets?.[0]) addPickedAsset(res.assets[0]);
        })
        .catch(() => Alert.alert('Upload Failed', 'Could not open image selector.'));
      return;
    }

    Alert.alert('Add photos', 'Choose a source', [
      {
        text: 'Take Photo',
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission Needed', 'Please allow camera access to capture a photo.');
            return;
          }
          const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.75 });
          if (!res.canceled && res.assets?.[0]) addPickedAsset(res.assets[0]);
        },
      },
      {
        text: 'Choose from Gallery',
        onPress: async () => {
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission Needed', 'Please allow photo library access to select a photo.');
            return;
          }
          const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
          if (!res.canceled && res.assets?.[0]) addPickedAsset(res.assets[0]);
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleRemovePhoto = (idx) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleEmailSupport = async () => {
    const configuredEmail = String(process.env.EXPO_PUBLIC_SUPPORT_EMAIL || '').trim();
    if (!configuredEmail) {
      Alert.alert(
        'Support Email Not Configured',
        'Please submit your issue using the form above. Our team will review your ticket shortly.'
      );
      return;
    }
    const subject = encodeURIComponent(`Macra Support — Order #${displayCode || 'General'}`);
    const body = encodeURIComponent(
      `Order ID: #${displayCode || 'N/A'}\nIssue: ${selectedCategory?.label || 'Not selected'}\nStatus: ${statusInfo.label}\n\nDetails:\n${description.trim() || '(Please describe your issue here)'}`
    );
    const mailUrl = `mailto:${configuredEmail}?subject=${subject}&body=${body}`;
    try {
      const canOpen = await Linking.canOpenURL(mailUrl);
      if (!canOpen) {
        Alert.alert('Email App Unavailable', `Please email us at ${configuredEmail} with Order #${displayCode}.`);
        return;
      }
      await Linking.openURL(mailUrl);
    } catch {
      Alert.alert('Email App Unavailable', `Please email us at ${configuredEmail}.`);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setErrorMsg('');

    if (!selectedCategory) {
      setErrorMsg('Please choose an issue category.');
      return;
    }
    if (isItemRelated && orderItems.length > 0 && selectedItemIds.length === 0) {
      setErrorMsg('Please select at least one affected item.');
      return;
    }
    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      setErrorMsg('Please describe your issue before submitting.');
      return;
    }

    const affectedNames = orderItems
      .filter((it, idx) => selectedItemIds.includes(String(it.id || idx)))
      .map((it) => `${it.quantity || 1}x ${it.name}`);

    const metaLines = [];
    if (displayCode) metaLines.push(`Order: #${displayCode}`);
    if (affectedNames.length > 0) metaLines.push(`Affected items: ${affectedNames.join(', ')}`);
    if (photos.length > 0) metaLines.push(`Attached photos: ${photos.length}`);
    const fullDescription = metaLines.length > 0
      ? `${trimmedDesc}\n\n---\n${metaLines.join('\n')}`
      : trimmedDesc;

    setSubmitting(true);
    try {
      const res = await supportRepository.submitTicket({
        category: selectedCategory.id,
        subject: `${selectedCategory.label}${displayCode ? ` (#${displayCode})` : ''}`.slice(0, 160),
        description: fullDescription,
        orderId: order?.id ? String(order.id) : undefined,
      });
      if (!res?.success || !res?.ticket) {
        setErrorMsg(res?.error || 'Could not submit your issue. Please try again.');
        return;
      }
      setCreatedTicket(res.ticket);
    } catch (err) {
      setErrorMsg(err?.message || 'Network error while submitting your issue.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToOrder = () => {
    setCreatedTicket(null);
    if (router.canGoBack()) {
      router.back();
    } else if (order?.id) {
      router.replace({ pathname: '/order-details', params: { orderId: order.id } });
    } else {
      router.replace('/orders');
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Perfectly Centered Header (no app logo) */}
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders'))}
          style={styles.backBtn}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={20} color={TEXT_DARK} />
        </Pressable>
        <View style={styles.headerTitleOverlay} pointerEvents="none">
          <AppText variant="h2" weight="bold" color={TEXT_DARK} align="center">
            Report an issue
          </AppText>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Order Summary Card */}
          {loadingOrder ? (
            <View style={styles.summaryCardLoading}>
              <ActivityIndicator color={PRIMARY_PINK} />
            </View>
          ) : order ? (
            <View style={styles.summaryCard}>
              {heroImage ? (
                <Image source={{ uri: heroImage }} style={styles.foodImage} resizeMode="cover" />
              ) : (
                <View style={[styles.foodImage, styles.foodImagePlaceholder]}>
                  <AppIcon name="shopping-bag" size={26} color={PRIMARY_PINK} />
                </View>
              )}
              <View style={styles.summaryMeta}>
                <AppText variant="h3" weight="bold" color={TEXT_DARK} numberOfLines={1}>
                  Order #{displayCode}
                </AppText>
                <View style={[styles.statusPill, { backgroundColor: statusInfo.bg }]}>
                  <AppIcon name={statusInfo.icon} size={12} color={statusInfo.fg} />
                  <AppText variant="caption" weight="bold" color={statusInfo.fg} style={{ marginLeft: 4 }}>
                    {statusInfo.label}
                  </AppText>
                </View>
                <AppText variant="body" weight="semibold" color={TEXT_DARK} numberOfLines={1} style={{ marginTop: 4 }}>
                  {firstItem
                    ? `${firstItem.quantity || 1} × ${firstItem.name}${orderItems.length > 1 ? ` + ${orderItems.length - 1} more` : ''}`
                    : 'Order details'}
                </AppText>
                {order.createdAt ? (
                  <AppText variant="caption" color={TEXT_MUTED} style={{ marginTop: 2 }}>
                    {formatOrderDate(order.createdAt)}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Choose an issue Dropdown */}
          <AppText variant="body" weight="bold" color={TEXT_DARK} style={styles.fieldLabel}>
            Choose an issue
          </AppText>
          <Pressable
            onPress={() => setShowDropdown(true)}
            style={styles.dropdownBox}
            accessibilityRole="button"
            accessibilityLabel="Choose an issue"
          >
            <AppText
              variant="body"
              color={selectedCategory ? TEXT_DARK : TEXT_MUTED}
              weight={selectedCategory ? 'semibold' : 'regular'}
              style={{ flex: 1 }}
            >
              {selectedCategory ? selectedCategory.label : 'Select an issue'}
            </AppText>
            <AppIcon name="chevron-down" size={18} color={TEXT_MUTED} />
          </Pressable>

          {/* Select Affected Items (for item-related issues) */}
          {orderItems.length > 0 && (!selectedCategory || isItemRelated) ? (
            <>
              <AppText variant="body" weight="bold" color={TEXT_DARK} style={styles.fieldLabel}>
                {orderItems.length > 1 ? 'Select affected items' : 'Select affected item'}
              </AppText>
              <View style={{ gap: 10 }}>
                {orderItems.map((it, idx) => {
                  const key = String(it.id || idx);
                  const checked = selectedItemIds.includes(key);
                  return (
                    <Pressable
                      key={key}
                      onPress={() => toggleItem(key)}
                      style={[styles.itemCheckCard, checked && styles.itemCheckCardActive]}
                    >
                      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                        {checked ? <AppIcon name="check" size={14} color="#FFFFFF" /> : null}
                      </View>
                      <AppText variant="body" weight="semibold" color={TEXT_DARK} style={{ flex: 1 }}>
                        {it.quantity || 1} × {it.name}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* Describe Your Issue */}
          <View style={styles.labelWithCounter}>
            <AppText variant="body" weight="bold" color={TEXT_DARK}>
              Describe your issue
            </AppText>
            <AppText variant="caption" color={TEXT_MUTED}>
              {description.length}/{MAX_DESC_LENGTH}
            </AppText>
          </View>
          <TextInput
            value={description}
            onChangeText={(txt) => {
              setDescription(txt.slice(0, MAX_DESC_LENGTH));
              if (errorMsg) setErrorMsg('');
            }}
            onFocus={() => {
              setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 180);
            }}
            placeholder="Tell us what happened..."
            placeholderTextColor="#9A8C93"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={styles.textArea}
            maxLength={MAX_DESC_LENGTH}
          />

          {/* Photo Attachments (Optional) */}
          <Pressable
            onPress={handleAddPhotos}
            style={styles.addPhotosBtn}
            accessibilityRole="button"
            accessibilityLabel="Add photos"
          >
            <AppIcon name="upload-cloud" size={20} color={PRIMARY_PINK} />
            <AppText variant="body" weight="bold" color={TEXT_DARK} style={{ marginLeft: 8 }}>
              Add photos (optional)
            </AppText>
          </Pressable>

          {photos.length > 0 ? (
            <View style={styles.photosRow}>
              {photos.map((p, idx) => (
                <View key={p.uri + idx} style={styles.photoThumbWrap}>
                  <Image source={{ uri: p.uri }} style={styles.photoThumb} />
                  <Pressable
                    onPress={() => handleRemovePhoto(idx)}
                    style={styles.removePhotoBtn}
                    hitSlop={6}
                    accessibilityLabel="Remove photo"
                  >
                    <AppIcon name="x" size={12} color="#FFFFFF" />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          {/* Validation / Error Banner */}
          {errorMsg ? (
            <View style={styles.errorBanner}>
              <AppIcon name="alert" size={15} color="#DC2626" />
              <AppText variant="caption" weight="semibold" color="#DC2626" style={{ marginLeft: 6, flex: 1 }}>
                {errorMsg}
              </AppText>
            </View>
          ) : null}

          {/* Primary Submit Button */}
          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel="Submit issue"
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <AppText variant="h3" weight="bold" color="#FFFFFF">
                Submit issue
              </AppText>
            )}
          </Pressable>

          {/* Secondary Email Support (No live chat / call / WhatsApp) */}
          <Pressable
            onPress={handleEmailSupport}
            style={styles.emailBtn}
            accessibilityRole="button"
            accessibilityLabel="Email support"
          >
            <AppIcon name="mail" size={18} color={PRIMARY_PINK} />
            <AppText variant="body" weight="bold" color={TEXT_DARK} style={{ marginLeft: 8 }}>
              Email support
            </AppText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Issue Category Dropdown Modal */}
      <Modal visible={showDropdown} transparent animationType="fade" onRequestClose={() => setShowDropdown(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowDropdown(false)}>
          <View style={styles.dropdownSheet}>
            <AppText variant="h3" weight="bold" color={TEXT_DARK} style={{ marginBottom: 12 }}>
              Choose an issue
            </AppText>
            {ISSUE_CATEGORIES.map((cat) => {
              const active = selectedCategory?.id === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    setSelectedCategory(cat);
                    setShowDropdown(false);
                    setErrorMsg('');
                  }}
                  style={[styles.dropdownOption, active && styles.dropdownOptionActive]}
                >
                  <AppText
                    variant="body"
                    weight={active ? 'bold' : 'regular'}
                    color={active ? PRIMARY_PINK : TEXT_DARK}
                  >
                    {cat.label}
                  </AppText>
                  {active ? <AppIcon name="check" size={16} color={PRIMARY_PINK} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Success Confirmation Modal */}
      <Modal visible={Boolean(createdTicket)} transparent animationType="fade" onRequestClose={handleBackToOrder}>
        <View style={styles.modalBackdrop}>
          <View style={styles.successCard}>
            <View style={styles.successIconCircle}>
              <AppIcon name="check" size={28} color={GREEN_TEXT} />
            </View>
            <AppText variant="h2" weight="bold" color={TEXT_DARK} align="center">
              Issue submitted successfully
            </AppText>
            <AppText variant="body" color={TEXT_MUTED} align="center" style={{ marginTop: 8, lineHeight: 21 }}>
              We've received your request. Our support team will review it.
            </AppText>
            {createdTicket?.ticketCode ? (
              <View style={styles.ticketPill}>
                <AppText variant="caption" weight="bold" color={PRIMARY_PINK}>
                  Ticket #{createdTicket.ticketCode}
                </AppText>
              </View>
            ) : null}
            <Pressable onPress={handleBackToOrder} style={[styles.submitBtn, { width: '100%', marginTop: 20 }]}>
              <AppText variant="body" weight="bold" color="#FFFFFF">
                Back to order
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BG_SNOW,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 54,
    backgroundColor: BG_SNOW,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleOverlay: {
    position: 'absolute',
    left: 60,
    right: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  summaryCardLoading: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F3E8EE',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F3E8EE',
    shadowColor: '#392631',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  foodImage: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: '#F8F2F5',
  },
  foodImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0F6',
  },
  summaryMeta: {
    flex: 1,
    marginLeft: 14,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 6,
  },
  fieldLabel: {
    marginTop: 22,
    marginBottom: 8,
  },
  labelWithCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 8,
  },
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
  },
  itemCheckCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  itemCheckCardActive: {
    borderColor: PASTEL_PINK,
    backgroundColor: '#FFFCFD',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: BORDER_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: PRIMARY_PINK,
    borderColor: PRIMARY_PINK,
  },
  textArea: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 112,
    fontSize: 15,
    color: TEXT_DARK,
  },
  addPhotosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: PRIMARY_PINK,
    borderRadius: 14,
    height: 50,
    marginTop: 16,
  },
  photosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  photoThumbWrap: {
    width: 68,
    height: 68,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(26, 11, 20, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 14,
  },
  submitBtn: {
    backgroundColor: PRIMARY_PINK,
    borderRadius: 16,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    shadowColor: PRIMARY_PINK,
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  emailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 11, 20, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dropdownSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    width: '100%',
    maxWidth: 400,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  dropdownOptionActive: {
    backgroundColor: '#FFF0F6',
  },
  successCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: GREEN_BG,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  ticketPill: {
    marginTop: 14,
    backgroundColor: '#FFF0F6',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PASTEL_PINK,
  },
});
