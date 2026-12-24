/**
 * Macra Food — Report an Issue Screen (Refined)
 * - Modern bottom sheet "Choose an issue" with drag handle, outline icons, radio selector & Confirm
 * - Dynamic issue categories mapped to actual order & payment status
 * - Conditional affected items (hidden initially, zero auto-selection, clears on category change)
 * - Redesigned "Photos (optional)" gallery with square dashed Add photo tile, preview modal,
 *   real backend upload (/api/v1/support/attachments), retry on failure & "Add photo" bottom sheet
 * - Submit disabled until valid & all uploads succeed
 * - Email support fallback (no live chat, chatbots, call, or WhatsApp)
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Animated,
  PanResponder,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { AppText, AppIcon } from '../components';
import orderRepository from '../repositories/orderRepository';
import supportRepository from '../repositories/supportRepository';
import useCustomerStore from '../store/useCustomerStore';
import { fontMetrics } from '../theme/typography';

const PRIMARY_PINK = '#FF2B85';
const BG_SNOW = '#FFFBFC';
const PASTEL_PINK = '#FFCAE4';
const SOFT_PINK = '#FFF0F6';
const TEXT_DARK = '#1A0B14';
const TEXT_MUTED = '#6B5A63';
const BORDER_COLOR = '#E8DCE2';
const GREEN_BG = '#DCFCE7';
const GREEN_TEXT = '#15803D';

const MAX_DESC_LENGTH = 1000;
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

const GENERAL_ISSUE_CATEGORIES = [
  { id: 'Account & Login issue', label: 'Account & Login issue', icon: 'user', itemRelated: false },
  { id: 'Payment & Billing issue', label: 'Payment & Billing issue', icon: 'credit-card', itemRelated: false },
  { id: 'Offers & Coupons issue', label: 'Offers & Coupons issue', icon: 'tag', itemRelated: false },
  { id: 'Delivery Coverage / Location', label: 'Delivery Coverage / Location', icon: 'map-pin', itemRelated: false },
  { id: 'Nutrition & Allergen inquiry', label: 'Nutrition & Allergen inquiry', icon: 'heart', itemRelated: false },
  { id: 'App bug or technical issue', label: 'App bug or technical issue', icon: 'alert', itemRelated: false },
  { id: 'Feedback or suggestion', label: 'Feedback or suggestion', icon: 'message-square', itemRelated: false },
  { id: 'Other general inquiry', label: 'Other general inquiry', icon: 'help-circle', itemRelated: false },
];

const ALL_ISSUE_CATEGORIES = [
  { id: 'Missing item', label: 'Missing item', icon: 'shopping-bag', itemRelated: true },
  { id: 'Incorrect item received', label: 'Incorrect item received', icon: 'package', itemRelated: true },
  { id: 'Food quality issue', label: 'Food quality issue', icon: 'alert', itemRelated: true },
  { id: 'Damaged packaging', label: 'Damaged packaging', icon: 'shopping-bag', itemRelated: true },
  { id: 'Delivery issue', label: 'Delivery issue', icon: 'truck', itemRelated: false },
  { id: 'Payment issue', label: 'Payment issue', icon: 'credit-card', itemRelated: false },
  { id: 'Refund-related issue', label: 'Refund-related issue', icon: 'rotate-ccw', itemRelated: false },
  { id: 'Order cancellation issue', label: 'Order cancellation issue', icon: 'x-circle', itemRelated: false },
  { id: 'Unexpected cancellation', label: 'Unexpected cancellation', icon: 'alert', itemRelated: false },
  { id: 'Other issue', label: 'Other issue', icon: 'help-circle', itemRelated: false },
];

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
  return { bg: SOFT_PINK, fg: PRIMARY_PINK, label: s.replace(/_/g, ' ') || 'Active', icon: 'clock' };
}

function BottomSheet({ visible, title, onClose, children }) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    if (visible) {
      translateY.setValue(360);
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: Platform.OS !== 'web',
        bounciness: 4,
        speed: 18,
      }).start();
    }
  }, [visible, translateY]);

  const dismiss = () => {
    Animated.timing(translateY, {
      toValue: 420,
      duration: 180,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => onClose());
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) => gs.dy > 8,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 90 || gs.vy > 0.9) {
          dismiss();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        }
      },
    })
  ).current;

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.sheetBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
        <Animated.View
          style={[
            styles.sheetContainer,
            { paddingBottom: Math.max(insets.bottom + 14, 24), transform: [{ translateY }] },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View style={styles.dragHandle} />
            <View style={styles.sheetHeader}>
              <AppText variant="h3" weight="bold" color={TEXT_DARK}>
                {title}
              </AppText>
              <Pressable onPress={dismiss} style={styles.sheetCloseBtn} hitSlop={8} accessibilityLabel="Close">
                <AppIcon name="x" size={18} color={TEXT_MUTED} />
              </Pressable>
            </View>
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function ReportIssueScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const pickerBusyRef = useRef(false);
  const { isAuthenticated, authToken, customer } = useCustomerStore();

  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [draftCategory, setDraftCategory] = useState(null);
  const [showIssueSheet, setShowIssueSheet] = useState(false);

  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [description, setDescription] = useState('');

  // Each photo: { id, localUri, name, mimeType, file, status: 'uploading'|'uploaded'|'failed', remoteUrl, error }
  const [photos, setPhotos] = useState([]);
  const [showPhotoSheet, setShowPhotoSheet] = useState(false);
  const [previewPhotoUri, setPreviewPhotoUri] = useState(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);
  const idempotencyKeyRef = useRef(`tkt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (params.general === '1' || !isAuthenticated || !authToken || customer?.isGuest) {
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
          setOrder(found || res.orders[0]);
        }
      } catch {
        // Leave null order
      } finally {
        if (alive) setLoadingOrder(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [params.orderId, isAuthenticated, authToken]);

  const isGeneralInquiry = params.general === '1';
  const categories = isGeneralInquiry ? GENERAL_ISSUE_CATEGORIES : ALL_ISSUE_CATEGORIES;
  const isItemRelated = Boolean(selectedCategory?.itemRelated);
  const orderItems = Array.isArray(order?.items) ? order.items : [];
  const firstItem = orderItems[0] || null;
  const heroImage = firstItem?.image || firstItem?.imageUrl || null;
  const displayCode = order?.displayCode || order?.orderCode || order?.id || '';
  const statusInfo = statusBadgeStyle(order?.status);

  const anyUploading = photos.some((p) => p.status === 'uploading');
  const anyFailedUpload = photos.some((p) => p.status === 'failed');
  const isFormValid =
    Boolean(selectedCategory) &&
    (!isItemRelated || orderItems.length === 0 || selectedItemIds.length > 0) &&
    description.trim().length > 0 &&
    !anyUploading &&
    !anyFailedUpload;

  const openIssueSheet = () => {
    setDraftCategory(selectedCategory);
    setShowIssueSheet(true);
  };

  const confirmIssueSelection = () => {
    if (draftCategory) {
      setSelectedCategory(draftCategory);
      // Clear irrelevant item selections when switching to a non-item-related category
      if (!draftCategory.itemRelated) {
        setSelectedItemIds([]);
      }
      setErrorMsg('');
    }
    setShowIssueSheet(false);
  };

  const toggleItem = (idKey) => {
    setSelectedItemIds((prev) =>
      prev.includes(idKey) ? prev.filter((x) => x !== idKey) : [...prev, idKey]
    );
    setErrorMsg('');
  };

  const uploadSinglePhoto = async (photoEntry) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoEntry.id ? { ...p, status: 'uploading', error: null } : p))
    );
    try {
      const uploaded = await supportRepository.uploadAttachment({
        uri: photoEntry.localUri,
        name: photoEntry.name,
        mimeType: photoEntry.mimeType,
        file: photoEntry.file,
      });
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoEntry.id
            ? { ...p, status: 'uploaded', remoteUrl: uploaded?.url || null, error: null }
            : p
        )
      );
    } catch (err) {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoEntry.id
            ? { ...p, status: 'failed', error: err?.message || 'Upload failed' }
            : p
        )
      );
    }
  };

  const enqueueAssets = (assets) => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      Alert.alert('Limit Reached', `You can attach up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const picked = (assets || []).slice(0, remaining);
    const validEntries = [];
    for (const asset of picked) {
      if (!asset?.uri) continue;
      if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
        Alert.alert('File Too Large', 'Each photo must be smaller than 5 MB.');
        continue;
      }
      validEntries.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        localUri: asset.uri,
        name: asset.fileName || `issue_${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        file: asset.file || null,
        status: 'uploading',
        remoteUrl: null,
        error: null,
      });
    }
    if (validEntries.length === 0) return;
    setPhotos((prev) => [...prev, ...validEntries]);
    validEntries.forEach((entry) => uploadSinglePhoto(entry));
  };

  const handlePickFromCamera = async () => {
    if (pickerBusyRef.current) return;
    pickerBusyRef.current = true;
    setShowPhotoSheet(false);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera Permission Needed', 'Please allow camera access in Settings to take a photo.');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.75 });
      if (!res.canceled && res.assets?.length) enqueueAssets(res.assets);
    } catch {
      Alert.alert('Camera Error', 'Could not open the camera on this device.');
    } finally {
      pickerBusyRef.current = false;
    }
  };

  const handlePickFromGallery = async () => {
    if (pickerBusyRef.current) return;
    pickerBusyRef.current = true;
    setShowPhotoSheet(false);
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Gallery Permission Needed', 'Please allow photo library access in Settings.');
          return;
        }
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.75,
        allowsMultipleSelection: true,
        selectionLimit: MAX_PHOTOS - photos.length,
      });
      if (!res.canceled && res.assets?.length) enqueueAssets(res.assets);
    } catch {
      Alert.alert('Gallery Error', 'Could not open photo library.');
    } finally {
      pickerBusyRef.current = false;
    }
  };

  const handleRemovePhoto = (id) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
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
    if (submitting || !isFormValid) return;
    setErrorMsg('');

    const affectedNames = isItemRelated
      ? orderItems
          .filter((it, idx) => selectedItemIds.includes(String(it.id || idx)))
          .map((it) => `${it.quantity || 1}x ${it.name}`)
      : [];

    const metaLines = [];
    if (displayCode) metaLines.push(`Order: #${displayCode}`);
    if (affectedNames.length > 0) metaLines.push(`Affected items: ${affectedNames.join(', ')}`);
    const fullDescription =
      metaLines.length > 0 ? `${description.trim()}\n\n---\n${metaLines.join('\n')}` : description.trim();

    const attachmentUrls = photos
      .filter((p) => p.status === 'uploaded' && p.remoteUrl)
      .map((p) => p.remoteUrl);

    setSubmitting(true);
    try {
      const res = await supportRepository.submitTicket({
        category: selectedCategory.id,
        subject: `${selectedCategory.label}${displayCode ? ` (#${displayCode})` : ''}`.slice(0, 160),
        description: fullDescription,
        orderId: order?.id ? String(order.id) : undefined,
        attachmentUrls,
        idempotencyKey: idempotencyKeyRef.current,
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
      {/* Centered Header */}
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
            {isGeneralInquiry ? 'General inquiry' : 'Report an issue'}
          </AppText>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Compact Order Summary Card */}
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
                  <AppIcon name="shopping-bag" size={24} color={PRIMARY_PINK} />
                </View>
              )}
              <View style={styles.summaryMeta}>
                <View style={styles.summaryTopRow}>
                  <AppText variant="body" weight="bold" color={TEXT_DARK} numberOfLines={1} style={{ flex: 1 }}>
                    Order #{displayCode}
                  </AppText>
                  <View style={[styles.statusPill, { backgroundColor: statusInfo.bg }]}>
                    <AppIcon name={statusInfo.icon} size={11} color={statusInfo.fg} />
                    <AppText variant="tiny" weight="bold" color={statusInfo.fg} style={{ marginLeft: 3 }}>
                      {statusInfo.label}
                    </AppText>
                  </View>
                </View>
                <AppText variant="caption" weight="semibold" color={TEXT_DARK} numberOfLines={2} style={{ marginTop: 4 }}>
                  {firstItem
                    ? `${firstItem.quantity || 1} × ${firstItem.name}${orderItems.length > 1 ? ` + ${orderItems.length - 1} more` : ''}`
                    : 'Order details'}
                </AppText>
                {order.createdAt ? (
                  <AppText variant="tiny" color={TEXT_MUTED} style={{ marginTop: 2 }}>
                    {formatOrderDate(order.createdAt)}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Choose an issue Dropdown (Mandatory) */}
          <AppText variant="body" weight="bold" color={TEXT_DARK} style={styles.fieldLabel}>
            Choose an issue <AppText variant="body" weight="bold" color={PRIMARY_PINK}>*</AppText>
          </AppText>
          <Pressable
            onPress={openIssueSheet}
            style={[styles.dropdownBox, selectedCategory && { borderColor: PASTEL_PINK }]}
            accessibilityRole="button"
            accessibilityLabel="Choose an issue"
          >
            {selectedCategory ? (
              <AppIcon name={selectedCategory.icon} size={18} color={PRIMARY_PINK} style={{ marginRight: 10 }} />
            ) : null}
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

          {/* Conditional Affected Items (Hidden until an item-related issue is chosen) */}
          {isItemRelated && orderItems.length > 0 ? (
            <>
              <AppText variant="body" weight="bold" color={TEXT_DARK} style={styles.fieldLabel}>
                {orderItems.length > 1 ? 'Select affected items' : 'Select affected item'}{' '}
                <AppText variant="body" weight="bold" color={PRIMARY_PINK}>*</AppText>
              </AppText>
              <View style={{ gap: 10 }}>
                {orderItems.map((it, idx) => {
                  const key = String(it.id || idx);
                  const checked = selectedItemIds.includes(key);
                  const img = it.image || it.imageUrl;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => toggleItem(key)}
                      style={[styles.itemCheckCard, checked && styles.itemCheckCardActive]}
                    >
                      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                        {checked ? <AppIcon name="check" size={13} color="#FFFFFF" /> : null}
                      </View>
                      {img ? (
                        <Image source={{ uri: img }} style={styles.itemMiniImg} resizeMode="cover" />
                      ) : null}
                      <AppText variant="body" weight="semibold" color={TEXT_DARK} style={{ flex: 1 }} numberOfLines={2}>
                        {it.quantity || 1} × {it.name}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* Describe Your Issue (Mandatory) */}
          <View style={styles.labelWithCounter}>
            <AppText variant="body" weight="bold" color={TEXT_DARK}>
              Describe your issue <AppText variant="body" weight="bold" color={PRIMARY_PINK}>*</AppText>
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

          {/* Redesigned Photos Gallery (Full-width upload bar when empty, horizontal tiles with thumbnails) */}
          <View style={styles.labelWithCounter}>
            <AppText variant="body" weight="bold" color={TEXT_DARK}>
              Photos (optional)
            </AppText>
            <AppText variant="caption" color={TEXT_MUTED}>
              {photos.length}/{MAX_PHOTOS}
            </AppText>
          </View>
          {photos.length === 0 ? (
            <Pressable
              onPress={() => setShowPhotoSheet(true)}
              style={styles.addPhotoFullWidth}
              accessibilityRole="button"
              accessibilityLabel="Add photos"
            >
              <AppIcon name="upload-cloud" size={20} color={PRIMARY_PINK} />
              <AppText variant="body" weight="bold" color={PRIMARY_PINK} style={{ marginLeft: 8 }}>
                Add photos (optional)
              </AppText>
            </Pressable>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryRow}>
              {photos.map((p) => (
                <View key={p.id} style={styles.thumbTile}>
                  <Pressable onPress={() => setPreviewPhotoUri(p.localUri)} style={StyleSheet.absoluteFill}>
                    <Image source={{ uri: p.localUri }} style={styles.thumbImage} />
                  </Pressable>
                  {p.status === 'uploading' ? (
                    <View style={styles.thumbOverlay}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    </View>
                  ) : null}
                  {p.status === 'failed' ? (
                    <Pressable onPress={() => uploadSinglePhoto(p)} style={[styles.thumbOverlay, { backgroundColor: 'rgba(220,38,38,0.75)' }]}>
                      <AppIcon name="refresh" size={18} color="#FFFFFF" />
                      <AppText variant="tiny" weight="bold" color="#FFFFFF" style={{ marginTop: 2 }}>
                        Retry
                      </AppText>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => handleRemovePhoto(p.id)}
                    style={styles.removePhotoBtn}
                    hitSlop={6}
                    accessibilityLabel="Remove photo"
                  >
                    <AppIcon name="x" size={12} color="#FFFFFF" />
                  </Pressable>
                </View>
              ))}

              {photos.length < MAX_PHOTOS ? (
                <Pressable
                  onPress={() => setShowPhotoSheet(true)}
                  style={styles.addPhotoTile}
                  accessibilityRole="button"
                  accessibilityLabel="Add photo"
                >
                  <AppIcon name="upload-cloud" size={20} color={PRIMARY_PINK} />
                  <AppText variant="tiny" weight="bold" color={PRIMARY_PINK} style={{ marginTop: 4 }}>
                    Add photo
                  </AppText>
                </Pressable>
              ) : null}
            </ScrollView>
          )}

          {anyFailedUpload ? (
            <AppText variant="tiny" color="#DC2626" style={{ marginTop: 6 }}>
              One or more photos failed to upload. Tap Retry or remove them before submitting.
            </AppText>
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

          {/* Primary Submit Button (disabled until valid & uploads finish) */}
          <Pressable
            onPress={handleSubmit}
            disabled={submitting || !isFormValid}
            style={[styles.submitBtn, (!isFormValid || submitting) && styles.submitBtnDisabled]}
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
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Sheet: Choose an issue (All 10 categories, fixed header & Confirm, scrollable list) */}
      <BottomSheet
        visible={showIssueSheet}
        title="Choose an issue"
        onClose={() => setShowIssueSheet(false)}
      >
        <ScrollView
          style={{ flexShrink: 1, maxHeight: 520 }}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
          showsVerticalScrollIndicator={false}
        >
          {categories.map((cat) => {
            const active = draftCategory?.id === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setDraftCategory(cat)}
                style={[styles.sheetOption, active && styles.sheetOptionActive]}
              >
                <View style={[styles.sheetOptionIcon, active && { backgroundColor: '#FFE0EF' }]}>
                  <AppIcon name={cat.icon} size={18} color={active ? PRIMARY_PINK : TEXT_DARK} />
                </View>
                <AppText
                  variant="body"
                  weight={active ? 'bold' : 'semibold'}
                  color={TEXT_DARK}
                  style={{ flex: 1 }}
                >
                  {cat.label}
                </AppText>
                <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
                  {active ? <View style={styles.radioInner} /> : null}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
        <Pressable
          onPress={confirmIssueSelection}
          disabled={!draftCategory}
          style={[styles.sheetConfirmBtn, !draftCategory && styles.submitBtnDisabled]}
        >
          <AppText variant="body" weight="bold" color="#FFFFFF">
            Confirm
          </AppText>
        </Pressable>
      </BottomSheet>

      {/* Bottom Sheet: Add photo source */}
      <BottomSheet
        visible={showPhotoSheet}
        title="Add photo"
        onClose={() => setShowPhotoSheet(false)}
      >
        <View style={{ gap: 10 }}>
          {Platform.OS !== 'web' ? (
            <Pressable onPress={handlePickFromCamera} style={styles.sourceOption}>
              <View style={styles.sourceIconCircle}>
                <AppIcon name="camera" size={20} color={PRIMARY_PINK} />
              </View>
              <AppText variant="body" weight="bold" color={TEXT_DARK} style={{ flex: 1 }}>
                Take a photo
              </AppText>
              <AppIcon name="chevron-right" size={18} color={TEXT_MUTED} />
            </Pressable>
          ) : null}
          <Pressable onPress={handlePickFromGallery} style={styles.sourceOption}>
            <View style={styles.sourceIconCircle}>
              <AppIcon name="image" size={20} color={PRIMARY_PINK} />
            </View>
            <AppText variant="body" weight="bold" color={TEXT_DARK} style={{ flex: 1 }}>
              Choose from gallery
            </AppText>
            <AppIcon name="chevron-right" size={18} color={TEXT_MUTED} />
          </Pressable>
        </View>
      </BottomSheet>

      {/* Fullscreen Photo Preview Modal */}
      <Modal visible={Boolean(previewPhotoUri)} transparent animationType="fade" onRequestClose={() => setPreviewPhotoUri(null)}>
        <Pressable style={styles.previewBackdrop} onPress={() => setPreviewPhotoUri(null)}>
          {previewPhotoUri ? (
            <Image source={{ uri: previewPhotoUri }} style={styles.previewFullImage} resizeMode="contain" />
          ) : null}
          <Pressable onPress={() => setPreviewPhotoUri(null)} style={styles.previewCloseBtn}>
            <AppIcon name="x" size={22} color="#FFFFFF" />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Success Confirmation Modal */}
      <Modal visible={Boolean(createdTicket)} transparent animationType="fade" onRequestClose={() => router.replace('/orders')}>
        <View style={styles.centerModalBackdrop}>
          <View style={styles.successCard}>
            <View style={styles.successIconCircle}>
              <AppIcon name="check" size={28} color={GREEN_TEXT} />
            </View>
            <AppText variant="h2" weight="bold" color={TEXT_DARK} align="center">
              Support ticket submitted!
            </AppText>
            <AppText variant="body" color={TEXT_MUTED} align="center" style={{ marginTop: 8 }}>
              We're here to help. Our Macra Care team will review your request and respond through your support ticket.
            </AppText>
            {createdTicket ? (
              <View style={styles.successMetaBox}>
                <View style={styles.successMetaRow}>
                  <AppText variant="caption" color={TEXT_MUTED}>Ticket ID</AppText>
                  <AppText variant="caption" weight="bold" color={PRIMARY_PINK}>#{createdTicket.ticketCode || createdTicket.id}</AppText>
                </View>
                {displayCode ? (
                  <View style={styles.successMetaRow}>
                    <AppText variant="caption" color={TEXT_MUTED}>Order ID</AppText>
                    <AppText variant="caption" weight="bold" color={TEXT_DARK}>#{displayCode}</AppText>
                  </View>
                ) : null}
                <View style={styles.successMetaRow}>
                  <AppText variant="caption" color={TEXT_MUTED}>Issue</AppText>
                  <AppText variant="caption" weight="bold" color={TEXT_DARK}>{createdTicket.category || selectedCategory?.label}</AppText>
                </View>
                <View style={styles.successMetaRow}>
                  <AppText variant="caption" color={TEXT_MUTED}>Status</AppText>
                  <AppText variant="caption" weight="bold" color="#1D4ED8">{String(createdTicket.status || 'OPEN').replace(/_/g, ' ')}</AppText>
                </View>
              </View>
            ) : null}
            <Pressable
              onPress={() => {
                const tid = createdTicket?.id;
                setCreatedTicket(null);
                if (tid) {
                  router.replace({ pathname: '/ticket-details', params: { ticketId: tid } });
                } else {
                  router.replace('/my-tickets');
                }
              }}
              style={[styles.submitBtn, { width: '100%', marginTop: 18 }]}
            >
              <AppText variant="body" weight="bold" color="#FFFFFF">
                View Support Ticket
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                setCreatedTicket(null);
                router.replace('/orders');
              }}
              style={styles.backToOrdersBtn}
            >
              <AppText variant="body" weight="bold" color={PRIMARY_PINK}>
                Back to Orders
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
    height: 52,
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
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F3E8EE',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F3E8EE',
  },
  foodImage: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: '#F8F2F5',
  },
  foodImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SOFT_PINK,
  },
  summaryMeta: {
    flex: 1,
    marginLeft: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  fieldLabel: {
    marginTop: 20,
    marginBottom: 8,
  },
  labelWithCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 8,
  },
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
  },
  itemCheckCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  itemCheckCardActive: {
    borderColor: PRIMARY_PINK,
    backgroundColor: SOFT_PINK,
  },
  itemMiniImg: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#F8F2F5',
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
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 108,
    ...fontMetrics('body'),
    color: TEXT_DARK,
  },
  galleryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  addPhotoFullWidth: {
    width: '100%',
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: PRIMARY_PINK,
    backgroundColor: SOFT_PINK,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoTile: {
    width: 82,
    height: 82,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: PRIMARY_PINK,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbTile: {
    width: 82,
    height: 82,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F8F2F5',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 11, 20, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(26, 11, 20, 0.78)',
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
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  submitBtnDisabled: {
    backgroundColor: '#F4A6C8',
  },
  emailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
  // Bottom Sheet styles
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 11, 20, 0.42)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '88%',
  },
  dragArea: {
    paddingBottom: 10,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DDD0D6',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8F2F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    backgroundColor: '#FFFFFF',
  },
  sheetOptionActive: {
    borderColor: PRIMARY_PINK,
    backgroundColor: SOFT_PINK,
  },
  sheetOptionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBBDC4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: PRIMARY_PINK,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: PRIMARY_PINK,
  },
  sheetConfirmBtn: {
    backgroundColor: PRIMARY_PINK,
    borderRadius: 14,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  sourceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    backgroundColor: '#FFFFFF',
  },
  sourceIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewFullImage: {
    width: '92%',
    height: '78%',
  },
  previewCloseBtn: {
    position: 'absolute',
    top: 48,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 11, 20, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
  successMetaBox: {
    width: '100%',
    backgroundColor: BG_SNOW,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    gap: 6,
  },
  successMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backToOrdersBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PASTEL_PINK,
    backgroundColor: SOFT_PINK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  ticketPill: {
    marginTop: 14,
    backgroundColor: SOFT_PINK,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PASTEL_PINK,
  },
});
