/**
 * Saved Addresses Screen
 * Figma reference: 96:2706
 * Address management, default selection, and cart/kitchen mismatch protection.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, Modal, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppIcon, PrimaryButton, SecondaryButton } from '../components';
import { ListScreenSkeleton } from '../components/common/Skeletons';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import useLocationStore from '../store/useLocationStore';
import addressRepository from '../repositories/addressRepository';
import kitchenRepository from '../repositories/kitchenRepository';

export default function AddressesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  // Right after sign-up: the customer may add an address now or skip and browse first.
  const isOnboarding = params.onboarding === '1';
  const {
    savedAddresses,
    setSavedAddresses,
    selectedAddress,
    setSelectedAddress,
    assignedKitchen,
    setAssignedKitchen,
  } = useCustomerStore();

  const { items: cartItems, clearCart } = useCartStore();

  const [addresses, setAddresses] = useState(savedAddresses || []);
  const [pendingAddress, setPendingAddress] = useState(null);
  const [pendingKitchen, setPendingKitchen] = useState(null);
  const [showMismatchModal, setShowMismatchModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadState, setLoadState] = useState('loading'); // loading | ready | error

  useEffect(() => {
    if (isOnboarding) {
      router.replace({ pathname: '/address-edit', params: { onboarding: '1', returnTo: '/home' } });
      return;
    }
    loadAddresses();
  }, [isOnboarding]);

  const loadAddresses = async () => {
    try {
      const list = await addressRepository.getAddresses();
      setAddresses(list);
      setSavedAddresses(list);
      setLoadState('ready');
    } catch (err) {
      setLoadState('error');
      setErrorMsg(err?.message || 'Could not load your addresses.');
    }
  };

  const handleSelectAddress = async (addr) => {
    setErrorMsg('');
    if (!addr || selectedAddress?.id === addr.id) return;

    if (addr.latitude == null || addr.longitude == null) {
      setErrorMsg('Pin this address on the map before delivering to it.');
      return;
    }

    const previousAddress = selectedAddress;
    // Optimistically update selection immediately for instant, lag-free switching
    setSelectedAddress(addr);

    let assignment;
    try {
      assignment = await kitchenRepository.assignKitchen({
        latitude: addr.latitude,
        longitude: addr.longitude,
      });
    } catch (err) {
      setSelectedAddress(previousAddress);
      setErrorMsg(err?.message || 'Could not check delivery for this address. Please try again.');
      return;
    }
    if (!assignment?.assignedKitchen) {
      setSelectedAddress(previousAddress);
      setErrorMsg(assignment?.assignmentReason || 'Macra does not deliver to this address yet.');
      return;
    }

    const targetKitchen = assignment.assignedKitchen;
    const currentKitchenId = assignedKitchen?.id;

    // Check if cart has items and kitchen differs
    if (cartItems && cartItems.length > 0 && targetKitchen && targetKitchen.id !== currentKitchenId) {
      setSelectedAddress(previousAddress);
      setPendingAddress(addr);
      setPendingKitchen(targetKitchen);
      setShowMismatchModal(true);
      return;
    }

    applyAddressSelection(addr, targetKitchen);
  };

  const applyAddressSelection = (addr, kitchen) => {
    setSelectedAddress({ ...addr, isDefault: true });
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === addr.id })));
    if (addr.latitude != null && addr.longitude != null) {
      useLocationStore.getState().setDeliveryFromSaved(addr);
    }
    if (kitchen) {
      setAssignedKitchen(kitchen);
    }
    // Persist default selection silently in background
    addressRepository.setDefaultAddress(addr.id).catch(() => {});
  };

  const handleConfirmClearCartAndSwitch = () => {
    if (pendingAddress) {
      clearCart();
      applyAddressSelection(pendingAddress, pendingKitchen);
    }
    setShowMismatchModal(false);
    setPendingAddress(null);
    setPendingKitchen(null);
  };

  const handleSetDefault = async (addrId) => {
    const res = await addressRepository.setDefaultAddress(addrId);
    if (res.success) {
      loadAddresses();
    }
  };

  const promptDelete = (addr) => {
    // Deleting is always allowed: past orders keep their own copy of the address.
    setAddressToDelete(addr);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (addressToDelete) {
      const res = await addressRepository.deleteAddress(addressToDelete.id);
      if (res.success) {
        setShowDeleteModal(false);
        setAddressToDelete(null);
        loadAddresses();
      } else {
        setErrorMsg(res.error || 'Failed to delete address.');
        setShowDeleteModal(false);
      }
    }
  };

  const handleAddNewAddress = () => {
    if (addresses.length >= 10) {
      setErrorMsg('Maximum limit of 10 saved addresses reached. Please delete an older address.');
      return;
    }
    // One add-address flow everywhere: the address form (map + fields), then back here or home.
    router.push({ pathname: '/address-edit', params: isOnboarding ? { returnTo: '/home' } : {} });
  };

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Balanced 3-slot centered header */}
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} style={styles.backBtn} hitSlop={12} accessibilityLabel="Go back">
          <AppIcon name="arrow-left" size={18} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary} align="center" style={styles.headerTitle}>
          Address Book
        </AppText>
        <View style={styles.headerSpacer} />
      </View>

      {/* Top Add Address Action Card (matching reference) */}
      <Pressable
        onPress={handleAddNewAddress}
        style={styles.addTopCard}
        accessibilityRole="button"
        accessibilityLabel="Add Address"
      >
        <View style={styles.addTopLeft}>
          <View style={styles.addPlusCircle}>
            <AppIcon name="plus" size={16} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="body" weight="bold" color={colors.accent}>
              Add New Address
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 1 }}>
              {addresses.length} of 10 saved
            </AppText>
          </View>
        </View>
        <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
      </Pressable>

      {/* Error Message */}
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 6, flex: 1 }}>
            {errorMsg}
          </AppText>
        </View>
      ) : null}

      <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.sectionLabel}>
        SAVED ADDRESSES
      </AppText>

      {loadState === 'loading' && addresses.length === 0 ? (
        <ListScreenSkeleton count={3} />
      ) : null}

      {loadState === 'ready' && addresses.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <AppIcon name="map-pin" size={24} color={colors.accent} />
          </View>
          <AppText variant="body" weight="bold" color={colors.textPrimary}>
            No saved addresses yet
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 4 }}>
            Add your Home, Work, or custom delivery spots for faster checkout.
          </AppText>
        </View>
      ) : null}

      {/* Address List */}
      <View style={styles.list}>
        {addresses.map((addr) => {
          const isSelected = selectedAddress?.id === addr.id;
          const iconName =
            addr.label === 'Home'
              ? 'home'
              : addr.label === 'Office' || addr.label === 'Work'
              ? 'briefcase'
              : addr.label === 'Friend & Family' || addr.label === 'Friends'
              ? 'users'
              : 'map-pin';
          const recipient = addr.recipientName || addr.receiverName || '';
          const phone = addr.recipientPhone || addr.receiverPhone || '';

          return (
            <Pressable
              key={addr.id}
              onPress={() => handleSelectAddress(addr)}
              style={[styles.card, isSelected && styles.selectedCard]}
            >
              <View style={styles.cardBodyRow}>
                {/* Left Icon Column */}
                <View style={styles.leftIconCol}>
                  <View style={[styles.typeIconCircle, isSelected && { backgroundColor: colors.accentSoft }]}>
                    <AppIcon name={iconName} size={18} color={isSelected ? colors.accent : colors.primary} />
                  </View>
                  {addr.isDefault ? (
                    <AppText variant="tiny" weight="bold" color={colors.accent} style={{ marginTop: 4 }}>
                      Default
                    </AppText>
                  ) : null}
                </View>

                {/* Right Content Column */}
                <View style={{ flex: 1 }}>
                  <View style={styles.cardTitleRow}>
                    <AppText variant="body" weight="bold" color={colors.textPrimary} style={{ flex: 1 }} numberOfLines={1}>
                      {addr.label}
                    </AppText>
                    {isSelected ? (
                      <View style={styles.activePill}>
                        <AppText variant="tiny" weight="bold" color={colors.surface}>
                          SELECTED
                        </AppText>
                      </View>
                    ) : null}
                  </View>

                  {recipient ? (
                    <AppText variant="caption" weight="semibold" color={colors.textPrimary} style={{ marginTop: 2 }}>
                      {recipient}
                    </AppText>
                  ) : null}

                  <AppText variant="caption" color={colors.textSecondary} style={styles.formattedText}>
                    {addr.formattedAddress}
                  </AppText>

                  {phone ? (
                    <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 4 }}>
                      Phone number: {phone}
                    </AppText>
                  ) : null}

                  {/* Compact Icon Actions Row (matching reference) */}
                  <View style={styles.iconActionsRow}>
                    <Pressable
                      onPress={() => router.push(`/address-edit?id=${addr.id}`)}
                      style={styles.circleActionBtn}
                      hitSlop={6}
                      accessibilityLabel="Edit address"
                    >
                      <AppIcon name="edit" size={14} color={colors.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => promptDelete(addr)}
                      style={[styles.circleActionBtn, { borderColor: '#FECACA', backgroundColor: '#FEF2F2' }]}
                      hitSlop={6}
                      accessibilityLabel="Delete address"
                    >
                      <AppIcon name="trash-2" size={14} color={colors.error} />
                    </Pressable>
                    {!isSelected ? (
                      <Pressable
                        onPress={() => handleSelectAddress(addr)}
                        style={styles.deliverHereBtn}
                        hitSlop={6}
                      >
                        <AppText variant="tiny" weight="bold" color={colors.accent}>
                          Deliver Here
                        </AppText>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Kitchen Mismatch & Cart Protection Modal */}
      <Modal
        visible={showMismatchModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMismatchModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <AppIcon name="alert" size={32} color={colors.accent} />
            </View>

            <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.modalTitle}>
              Kitchen Assignment Change
            </AppText>

            <AppText variant="body" color={colors.textSecondary} align="center" style={styles.modalBody}>
              Your selected address ({pendingAddress?.area}) is serviced by{' '}
              <AppText variant="body" weight="bold" color={colors.forestGreen}>
                {pendingKitchen?.name || 'a different hub'}
              </AppText>
              .
              {'\n\n'}
              Your current basket contains items from{' '}
              <AppText variant="body" weight="bold" color={colors.forestGreen}>
                {assignedKitchen?.name || 'your previous hub'}
              </AppText>
              . To ensure peak freshness and food safety, items from different kitchens cannot be mixed.
            </AppText>

            <View style={styles.modalActionCol}>
              <PrimaryButton
                title="Clear Cart & Switch Address"
                onPress={handleConfirmClearCartAndSwitch}
                style={styles.modalClearBtn}
              />
              <SecondaryButton
                title="Keep Basket & Cancel"
                onPress={() => setShowMismatchModal(false)}
                variant="outline"
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.modalTitle}>
              Delete Address?
            </AppText>
            <AppText variant="body" color={colors.textSecondary} align="center" style={styles.modalBody}>
              Are you sure you want to remove {addressToDelete?.label} ({addressToDelete?.area}) from your saved address book?
            </AppText>

            <View style={styles.modalActionsRow}>
              <SecondaryButton
                title="Cancel"
                onPress={() => setShowDeleteModal(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Delete"
                onPress={handleConfirmDelete}
                style={{ flex: 1, backgroundColor: colors.coral }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.screenPadding,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  addTopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
  },
  addTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm + 2,
  },
  addPlusCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
    paddingHorizontal: 2,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  list: {
    gap: spacing.sm + 4,
    marginBottom: spacing.xxl,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  selectedCard: {
    borderColor: colors.accent,
    borderWidth: 1.5,
    backgroundColor: '#FFFAFC',
  },
  cardBodyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
  },
  leftIconCol: {
    alignItems: 'center',
    width: 44,
  },
  typeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F8F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  activePill: {
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  formattedText: {
    marginTop: 3,
  },
  iconActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.sm + 2,
  },
  circleActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliverHereBtn: {
    marginLeft: 'auto',
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.coralLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  modalBody: {
    marginBottom: spacing.lg,
  },
  modalActionCol: {
    width: '100%',
    gap: spacing.sm,
  },
  modalClearBtn: {
    backgroundColor: colors.coral,
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.md,
  },
});

