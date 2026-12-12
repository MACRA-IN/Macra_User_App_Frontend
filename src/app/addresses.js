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
    loadAddresses();
  }, []);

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

    if (addr.latitude == null || addr.longitude == null) {
      setErrorMsg('Pin this address on the map before delivering to it.');
      return;
    }
    // Revalidate kitchen assignment for target address coordinates
    let assignment;
    try {
      assignment = await kitchenRepository.assignKitchen({
        latitude: addr.latitude,
        longitude: addr.longitude,
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Could not check delivery for this address. Please try again.');
      return;
    }
    if (!assignment?.assignedKitchen) {
      setErrorMsg(assignment?.assignmentReason || 'Macra does not deliver to this address yet.');
      return;
    }

    const targetKitchen = assignment.assignedKitchen;
    const currentKitchenId = assignedKitchen?.id;

    // Check if cart has items and kitchen differs
    if (cartItems && cartItems.length > 0 && targetKitchen && targetKitchen.id !== currentKitchenId) {
      setPendingAddress(addr);
      setPendingKitchen(targetKitchen);
      setShowMismatchModal(true);
      return;
    }

    // Apply address change directly
    applyAddressSelection(addr, targetKitchen);
  };

  const applyAddressSelection = (addr, kitchen) => {
    setSelectedAddress(addr);
    if (kitchen) {
      setAssignedKitchen(kitchen);
    }
    Alert.alert('Delivery Address Updated', `Delivering to ${addr.label} (${addr.area}).`);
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
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={18} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          Saved Addresses
        </AppText>
        <Pressable
          onPress={handleAddNewAddress}
          style={styles.addNavBtn}
          hitSlop={8}
        >
          <AppText variant="caption" weight="bold" color={colors.forestGreen}>
            Add New
          </AppText>
        </Pressable>
      </View>

      {/* Address Count Indicator */}
      <View style={styles.countRow}>
        <AppText variant="tiny" weight="medium" color={colors.textSecondary}>
          {addresses.length} of 10 addresses saved
        </AppText>
      </View>

      {/* Error Message */}
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 5, flex: 1 }}>
            {errorMsg}
          </AppText>
        </View>
      ) : null}

      {isOnboarding && (
        <View style={styles.countRow}>
          <AppText variant="body" color={colors.textSecondary}>
            Add where we should deliver. You can skip this and browse the menu; we will ask for an address at checkout.
          </AppText>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            <PrimaryButton title="Add address" onPress={handleAddNewAddress} />
            <SecondaryButton title="Skip for now" onPress={() => router.replace('/home')} />
          </View>
        </View>
      )}

      {loadState === 'loading' && <ListScreenSkeleton rows={3} />}
      {loadState === 'error' && (
        <View style={{ paddingHorizontal: 16 }}>
          <SecondaryButton title="Retry" onPress={() => { setErrorMsg(''); setLoadState('loading'); loadAddresses(); }} />
        </View>
      )}
      {loadState === 'ready' && addresses.length === 0 && !isOnboarding && (
        <AppText variant="body" color={colors.textSecondary} style={{ paddingHorizontal: 16 }}>
          No saved addresses yet. Tap "Add New" to add one.
        </AppText>
      )}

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

          return (
            <View key={addr.id} style={[styles.card, isSelected && styles.selectedCard]}>
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.labelRow}>
                  <AppIcon name={iconName} size={16} color={colors.accent} />
                  <AppText variant="body" weight="bold" color={colors.primary} style={{ marginLeft: 6 }}>
                    {addr.label}
                  </AppText>
                  {addr.isDefault && (
                    <View style={styles.defaultPill}>
                      <AppText variant="caption" weight="bold" color={colors.accent}>
                        DEFAULT
                      </AppText>
                    </View>
                  )}
                </View>

                {isSelected ? (
                  <View style={styles.activePill}>
                    <AppText variant="caption" weight="bold" color={colors.surface}>
                      ACTIVE DELIVER TO
                    </AppText>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => handleSelectAddress(addr)}
                    style={styles.deliverHereBtn}
                  >
                    <AppText variant="caption" weight="bold" color={colors.primary}>
                      Deliver Here
                    </AppText>
                  </Pressable>
                )}
              </View>

              {/* Recipient Details if ordering for someone else */}
              {addr.receiverName ? (
                <View style={styles.recipientRow}>
                  <AppIcon name="user" size={12} color={colors.textSecondary} />
                  <AppText variant="tiny" color={colors.textSecondary} style={{ marginLeft: 4 }}>
                    Recipient: {addr.receiverName} {addr.receiverPhone ? `• Phone: ${addr.receiverPhone}` : ''}
                  </AppText>
                </View>
              ) : null}

              {/* Address Details */}
              <AppText variant="body" color={colors.textPrimary} style={styles.formattedText}>
                {addr.formattedAddress}
              </AppText>

              {addr.deliveryInstructions ? (
                <View style={styles.instructionBox}>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Note: "{addr.deliveryInstructions}"
                  </AppText>
                </View>
              ) : null}

              {/* Kitchen Association */}
              <View style={styles.kitchenRow}>
                <AppIcon name="zap" size={12} color={colors.accent} />
                <AppText variant="caption" weight="semibold" color={colors.primary} style={{ marginLeft: 4, flex: 1 }}>
                  {addr.assignedKitchenName ? `Serviced by: ${addr.assignedKitchenName}` : 'Delivery checked when you select it'}
                </AppText>
              </View>

              {/* Card Actions */}
              <View style={styles.cardActions}>
                {!addr.isDefault && (
                  <Pressable
                    onPress={() => handleSetDefault(addr.id)}
                    style={styles.actionBtn}
                    hitSlop={6}
                  >
                    <AppText variant="caption" weight="semibold" color={colors.textSecondary}>
                      Set as Default
                    </AppText>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => router.push(`/address-edit?id=${addr.id}`)}
                  style={styles.actionBtn}
                  hitSlop={6}
                >
                  <AppText variant="caption" weight="semibold" color={colors.primary}>
                    Edit
                  </AppText>
                </Pressable>

                <Pressable
                  onPress={() => promptDelete(addr)}
                  style={styles.actionBtn}
                  hitSlop={6}
                >
                  <AppText variant="caption" weight="semibold" color={colors.error}>
                    Delete
                  </AppText>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>

      {/* Floating Add Address Bar */}
      <PrimaryButton
        title="Add Address"
        onPress={handleAddNewAddress}
        style={styles.bottomAddBtn}
      />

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
    marginBottom: spacing.lg,
  },
  backBtn: {
    paddingVertical: spacing.xs,
  },
  addNavBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.forestGreenSurface,
    borderRadius: radius.pill,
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
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  selectedCard: {
    borderColor: colors.forestGreen,
    borderWidth: 2,
    backgroundColor: '#FCFBF9',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  labelIcon: {
    fontSize: 18,
  },
  defaultPill: {
    backgroundColor: colors.forestGreenSurface,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
    marginLeft: spacing.xs,
  },
  activePill: {
    backgroundColor: colors.forestGreen,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  deliverHereBtn: {
    backgroundColor: colors.forestGreenSurface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  formattedText: {
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  countRow: {
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.sm,
  },
  recipientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.xs,
    marginBottom: spacing.xs,
  },
  instructionBox: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.sm,
    borderRadius: radius.sm,
    marginBottom: spacing.sm,
  },
  kitchenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  actionBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  bottomAddBtn: {
    marginBottom: spacing.xxl,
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
    lineHeight: 22,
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

