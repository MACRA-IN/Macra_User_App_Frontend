/**
 * SelectAddressSheet — Zepto-style bottom sheet for Cart checkout.
 * - Shows "Add New Address" FIRST (map pin prefilled to the Home browsing location).
 * - Below it: saved addresses with label, full address, and distance from the selected location.
 * - Never auto-selects default or nearby addresses; the user must tap one.
 * - Verifies road-distance serviceability before selecting and blocks unserviceable addresses.
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { colors, spacing, radius, shadows } from '../../theme';
import AppText from '../common/AppText';
import AppIcon from '../common/AppIcon';
import addressRepository from '../../repositories/addressRepository';
import kitchenRepository from '../../repositories/kitchenRepository';
import { calculateHaversineDistanceKm } from '../../services/location/placesSearchService';
import useCustomerStore from '../../store/useCustomerStore';
import useLocationStore from '../../store/useLocationStore';

function formatDistanceLabel(km) {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m from pinned spot`;
  return `${km.toFixed(1)} km from pinned spot`;
}

export default function SelectAddressSheet({
  visible,
  onClose,
  onAddNew,
  onSelected,
  referenceLocation = null,
}) {
  const savedAddresses = useCustomerStore((state) => state.savedAddresses || []);
  const selectedAddress = useCustomerStore((state) => state.selectedAddress);
  const [loadingList, setLoadingList] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErrorMsg('');
    setCheckingId(null);
    let active = true;
    setLoadingList(true);
    addressRepository
      .getAddresses()
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        useCustomerStore.getState().setSavedAddresses(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [visible]);

  const handlePickAddress = async (addr) => {
    if (!addr || checkingId) return;
    setErrorMsg('');
    if (addr.latitude == null || addr.longitude == null) {
      setErrorMsg('Please edit and pin this address on the map before delivering to it.');
      return;
    }
    setCheckingId(String(addr.id));
    try {
      const assignment = await kitchenRepository.assignKitchen({
        latitude: addr.latitude,
        longitude: addr.longitude,
      });
      if (!assignment?.isServiceable || !assignment?.assignedKitchen) {
        setErrorMsg(
          assignment?.message ||
            assignment?.assignmentReason ||
            "We don't deliver to this address yet. Please choose another address."
        );
        return;
      }
      useCustomerStore.getState().setSelectedAddress(addr);
      useCustomerStore.getState().setAssignedKitchen(assignment.assignedKitchen);
      useLocationStore.getState().setDeliveryFromSaved(addr);
      if (typeof onSelected === 'function') {
        onSelected(addr, assignment.assignedKitchen);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not verify delivery availability for this address.');
    } finally {
      setCheckingId(null);
    }
  };

  const refLat = referenceLocation?.latitude;
  const refLng = referenceLocation?.longitude;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropDismiss} onPress={onClose} accessibilityLabel="Close address sheet" />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <AppText variant="title3" weight="heavy" color={colors.textPrimary}>
              Select Delivery Address
            </AppText>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <AppIcon name="x" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <AppIcon name="alert" size={14} color={colors.error} />
              <AppText variant="caption" weight="semibold" color={colors.error} style={styles.errorText}>
                {errorMsg}
              </AppText>
            </View>
          ) : null}

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            {/* Add New Address FIRST */}
            <Pressable
              onPress={() => {
                onClose();
                if (typeof onAddNew === 'function') onAddNew();
              }}
              style={({ pressed }) => [styles.addNewRow, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel="Add New Address"
            >
              <View style={styles.addNewIcon}>
                <AppIcon name="plus" size={18} color={colors.accent} />
              </View>
              <View style={styles.rowText}>
                <AppText variant="body" weight="bold" color={colors.accent}>
                  Add New Address
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {referenceLocation?.area
                    ? `Pin at ${referenceLocation.area}`
                    : 'Add flat/floor, landmark & receiver details'}
                </AppText>
              </View>
              <AppIcon name="chevron-right" size={16} color={colors.accent} />
            </Pressable>

            <AppText variant="tiny" weight="bold" color={colors.textMuted} style={styles.sectionLabel}>
              SAVED ADDRESSES
            </AppText>

            {loadingList && savedAddresses.length === 0 ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="small" color={colors.accent} />
                <AppText variant="caption" color={colors.textSecondary} style={{ marginLeft: 8 }}>
                  Loading saved addresses...
                </AppText>
              </View>
            ) : savedAddresses.length === 0 ? (
              <AppText variant="caption" color={colors.textSecondary} style={styles.emptyText}>
                No saved addresses yet. Tap &quot;Add New Address&quot; above.
              </AppText>
            ) : (
              savedAddresses.map((addr) => {
                const isSelected = String(selectedAddress?.id || selectedAddress?.addressId || '') === String(addr.id);
                const isChecking = checkingId === String(addr.id);
                const distKm =
                  refLat != null && refLng != null && addr.latitude != null && addr.longitude != null
                    ? calculateHaversineDistanceKm(refLat, refLng, addr.latitude, addr.longitude)
                    : null;
                const distLabel = formatDistanceLabel(distKm);
                const fullText =
                  addr.formattedAddress ||
                  addr.addressLine ||
                  [addr.houseNumber, addr.buildingName, addr.area, addr.city, addr.pincode].filter(Boolean).join(', ');

                return (
                  <Pressable
                    key={String(addr.id)}
                    onPress={() => handlePickAddress(addr)}
                    disabled={Boolean(checkingId)}
                    style={({ pressed }) => [
                      styles.addressRow,
                      isSelected && styles.addressRowSelected,
                      pressed && { opacity: 0.85 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Deliver to ${addr.label || 'Saved Address'}`}
                  >
                    <View style={[styles.addrIcon, isSelected && styles.addrIconSelected]}>
                      <AppIcon
                        name={addr.label?.toLowerCase() === 'work' ? 'briefcase' : 'home'}
                        size={16}
                        color={isSelected ? '#FFFFFF' : colors.accent}
                      />
                    </View>
                    <View style={styles.rowText}>
                      <View style={styles.labelLine}>
                        <AppText variant="body" weight="bold" color={colors.textPrimary}>
                          {addr.label || 'Saved Address'}
                        </AppText>
                        {distLabel ? (
                          <AppText variant="tiny" color={colors.textMuted} style={styles.distText}>
                            {distLabel}
                          </AppText>
                        ) : null}
                      </View>
                      <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
                        {fullText}
                      </AppText>
                    </View>
                    {isChecking ? (
                      <ActivityIndicator size="small" color={colors.accent} />
                    ) : isSelected ? (
                      <AppIcon name="check-circle" size={18} color={colors.accent} />
                    ) : (
                      <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
                    )}
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.surface || '#FFFFFF',
    borderTopLeftRadius: radius.xl || 20,
    borderTopRightRadius: radius.xl || 20,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    maxHeight: '78%',
    ...(shadows?.lg || {}),
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  errorText: {
    marginLeft: 6,
    flex: 1,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    paddingBottom: spacing.md,
  },
  addNewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg || 14,
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft || '#FFF1F6',
    marginBottom: spacing.md,
  },
  addNewIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  sectionLabel: {
    letterSpacing: 0.6,
    marginBottom: spacing.xs,
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  emptyText: {
    paddingVertical: spacing.md,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border || '#E2E8F0',
    backgroundColor: '#FFFFFF',
    marginBottom: spacing.sm,
  },
  addressRowSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft || '#FFF6FA',
  },
  addrIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft || '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  addrIconSelected: {
    backgroundColor: colors.accent,
  },
  rowText: {
    flex: 1,
    marginRight: spacing.xs,
  },
  labelLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  distText: {
    marginLeft: 6,
  },
});
