/**
 * Macra Food — Delivery Address Confirmation Screen (Screen 4)
 * Allows reviewing and switching delivery addresses before checkout payment.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppInput,
  AppIcon,
  PrimaryButton,
} from '../components';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';

export default function CheckoutAddressScreen() {
  const router = useRouter();
  const {
    savedAddresses,
    selectedAddress,
    setSelectedAddress,
    assignedKitchen,
  } = useCustomerStore();
  const { checkKitchenMismatch } = useCartStore();

  const [chosenAddress, setChosenAddress] = useState(
    selectedAddress || (savedAddresses.length > 0 ? savedAddresses[0] : null)
  );
  const [instructions, setInstructions] = useState(
    selectedAddress?.deliveryInstructions || 'Leave at door'
  );

  const handleConfirmAddress = () => {
    if (chosenAddress) {
      setSelectedAddress({
        ...chosenAddress,
        deliveryInstructions: instructions,
      });
    }
    router.back();
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Delivery Address
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Choose destination for hot food delivery
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title="Confirm Address"
            icon={<AppIcon name="arrow-right" size={16} color={colors.surface} />}
            onPress={handleConfirmAddress}
            size="large"
          />
        </View>
      }
    >
      {/* Saved Addresses List */}
      <View style={styles.section}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.sectionHeader}>
          SAVED ADDRESSES
        </AppText>

        {savedAddresses.map((addr) => {
          const isSelected = chosenAddress?.id === addr.id;

          return (
            <Pressable
              key={addr.id}
              onPress={() => setChosenAddress(addr)}
              style={[
                styles.addressCard,
                isSelected && styles.addressCardSelected,
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <View style={styles.labelBadgeRow}>
                  <AppIcon
                    name={
                      addr.label === 'Home'
                        ? 'home'
                        : addr.label === 'Office' || addr.label === 'Work'
                        ? 'briefcase'
                        : addr.label === 'Friend & Family' || addr.label === 'Friends'
                        ? 'users'
                        : 'map-pin'
                    }
                    size={14}
                    color={colors.accent}
                  />
                  <AppText variant="body" weight="bold" color={colors.primary} style={styles.addressLabel}>
                    {addr.label || 'Delivery Spot'}
                  </AppText>
                  {addr.isDefault && (
                    <View style={styles.defaultPill}>
                      <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                        DEFAULT
                      </AppText>
                    </View>
                  )}
                </View>

                {/* Radio Circle */}
                <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                  {isSelected && <View style={styles.radioDot} />}
                </View>
              </View>

              <AppText variant="caption" color={colors.textPrimary} style={styles.addressLine}>
                {addr.addressLine || `${addr.houseNumber || ''} ${addr.buildingName || ''}, ${addr.area}`}
              </AppText>
              <AppText variant="tiny" color={colors.textMuted}>
                {[addr.city, addr.pincode].filter(Boolean).join(' - ')}
              </AppText>
            </Pressable>
          );
        })}

        {/* Add New Address Button */}
        <Pressable
          onPress={() => router.push({ pathname: '/address-edit', params: { returnTo: '/cart' } })}
          style={styles.addNewBtn}
        >
          <AppText variant="body" color={colors.forestGreen} style={styles.plusIcon}>
            +
          </AppText>
          <AppText variant="caption" weight="bold" color={colors.forestGreen}>
            Add New Delivery Address
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: '/location', params: { returnTo: '/cart' } })}
          style={styles.searchAreaLink}
        >
          <AppIcon name="map-pin" size={14} color={colors.primary} />
          <AppText variant="caption" weight="bold" color={colors.primary} style={{ marginLeft: 6 }}>
            Use GPS or Search Another Area
          </AppText>
        </Pressable>
      </View>

      {/* Delivery Instructions */}
      <View style={styles.instructionsCard}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.sectionHeader}>
          DELIVERY INSTRUCTIONS (OPTIONAL)
        </AppText>
        <AppInput
          value={instructions}
          onChangeText={setInstructions}
          placeholder="e.g. Ring bell once, leave at security gate..."
          containerStyle={styles.instructionInput}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  headerTitles: {
    flex: 1,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  addressCardSelected: {
    borderColor: colors.forestGreen,
    backgroundColor: '#F8FCF8',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  labelBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressLabel: {
    marginLeft: spacing.xs,
  },
  defaultPill: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.xs,
    marginLeft: spacing.sm,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleActive: {
    borderColor: colors.forestGreen,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.forestGreen,
  },
  addressLine: {
    lineHeight: 18,
    marginBottom: 2,
  },
  addNewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sageGreenLight,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.forestGreen,
    marginTop: spacing.xs,
  },
  searchAreaLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    marginTop: spacing.xs,
  },
  plusIcon: {
    marginRight: spacing.xs,
    fontSize: 20,
    fontWeight: 'bold',
  },
  instructionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  instructionInput: {
    marginBottom: 0,
  },
  footerBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

