/**
 * Macra Food — Complete Address (Screen 3)
 * Collects complete delivery address details with validation.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Switch } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppInput,
  AppIcon,
  PrimaryButton,
} from '../components';
import locationRepository from '../repositories/locationRepository';
import addressRepository from '../repositories/addressRepository';
import useCustomerStore from '../store/useCustomerStore';

const ADDRESS_LABELS = [
  { id: 'Home', label: 'Home', iconName: 'home' },
  { id: 'Office', label: 'Office', iconName: 'briefcase' },
  { id: 'Friend & Family', label: 'Friend & Family', iconName: 'users' },
  { id: 'Other', label: 'Other', iconName: 'map-pin' },
];

export default function CompleteAddressScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setSelectedAddress, addSavedAddress, savedAddresses, customer } = useCustomerStore();

  const area = params.area || '';
  const street = params.street || '';
  const pincode = params.pincode || '';
  const city = params.city || '';
  // Coordinates come from the confirmed map pin; there is no safe default.
  const latitude = params.lat ? parseFloat(params.lat) : NaN;
  const longitude = params.lng ? parseFloat(params.lng) : NaN;
  const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);

  const [houseNumber, setHouseNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [landmark, setLandmark] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('Home');
  const [isOrderingForOther, setIsOrderingForOther] = useState(false);
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [errors, setErrors] = useState({});

  const handleSubmit = async () => {
    if (!hasCoordinates) {
      setErrors({ general: 'We could not read the map pin for this address. Go back and confirm the pin again.' });
      return;
    }
    // 1. Check max 10 address limit
    const currentAddresses = savedAddresses || [];
    if (currentAddresses.length >= 10) {
      setErrors({
        general: 'Maximum limit of 10 saved addresses reached. Please delete an older address.',
      });
      return;
    }

    const newErrors = {};
    if (!houseNumber.trim()) {
      newErrors.houseNumber = 'House / Flat / Block no. is required';
    }

    if (isOrderingForOther) {
      if (!receiverName.trim()) {
        newErrors.receiverName = 'Receiver name is required';
      }
      const cleanPhone = receiverPhone.replace(/\D/g, '');
      if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
        newErrors.receiverPhone = 'Enter a valid 10-digit Indian mobile number';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    const formattedAddress = `${houseNumber.trim()}${floor ? ', ' + floor.trim() : ''}${
      buildingName ? ', ' + buildingName.trim() : ''
    }${landmark ? ', Near ' + landmark.trim() : ''}, ${[area, city].filter(Boolean).join(', ')}${pincode ? ' - ' + pincode : ''}`;

    const fullAddress = {
      id: `addr_${Date.now()}`,
      label: selectedLabel,
      flat: houseNumber.trim(),
      houseNumber: houseNumber.trim(),
      floor: floor.trim(),
      building: buildingName.trim(),
      buildingName: buildingName.trim(),
      landmark: landmark.trim(),
      area,
      city,
      pincode,
      receiverName: isOrderingForOther ? receiverName.trim() : '',
      receiverPhone: isOrderingForOther ? receiverPhone.replace(/\D/g, '') : '',
      deliveryInstructions: deliveryInstructions.trim(),
      latitude,
      longitude,
      lat: latitude,
      lng: longitude,
      formattedAddress,
      isDefault,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Store in customer store
    setSelectedAddress(fullAddress);
    addSavedAddress(fullAddress);

    // Persist to customer address book when signed in
    try {
      const saved = await addressRepository.addAddress(fullAddress);
      if (saved?.success && saved.address) {
        setSelectedAddress(saved.address);
      }
    } catch (_) {}

    // Navigate to Checking Neighbourhood
    router.push({
      pathname: '/location-checking',
      params: {
        lat: latitude.toString(),
        lng: longitude.toString(),
        area,
        addressLine: formattedAddress,
        isKitchenBusy: params.isKitchenBusy || 'false',
        isServiceable: params.isServiceable || 'true',
      },
    });
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/location'))}
            style={styles.backButton}
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Complete Address
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Step 3 of 4 • Delivery Details
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footer}>
          <PrimaryButton
            title="Save & Check Serviceability"
            onPress={handleSubmit}
            size="large"
          />
        </View>
      }
    >
      {/* Pinned Area Summary Banner */}
      <View style={styles.pinnedBanner}>
        <View style={styles.pinnedIconCircle}>
          <AppIcon name="map-pin" size={16} color={colors.accent} />
        </View>
        <View style={styles.pinnedTextCol}>
          <AppText variant="caption" weight="bold" color={colors.primary}>
            DELIVERING TO
          </AppText>
          <AppText variant="body" weight="heavy" color={colors.primary}>
            {[area, city].filter(Boolean).join(', ') || 'Pinned location'}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {street} • {pincode}
          </AppText>
        </View>
      </View>

      {/* Max limit / General error banner */}
      {errors.general ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={16} color="#DC2626" />
          <AppText variant="caption" weight="bold" color="#DC2626" style={{ marginLeft: 6, flex: 1 }}>
            {errors.general}
          </AppText>
        </View>
      ) : null}

      {/* Form Fields */}
      <View style={styles.formSection}>
        <AppText variant="title3" weight="bold" color={colors.forestGreen} style={styles.sectionTitle}>
          Address Details
        </AppText>

        <AppInput
          label="House / Flat / Block No. *"
          value={houseNumber}
          onChangeText={(val) => {
            setHouseNumber(val);
            if (errors.houseNumber) setErrors({ ...errors, houseNumber: null });
          }}
          placeholder="e.g. Flat 402, Tower B"
          error={errors.houseNumber}
        />

        <AppInput
          label="Floor (Optional)"
          value={floor}
          onChangeText={setFloor}
          placeholder="e.g. 4th Floor"
        />

        <AppInput
          label="Apartment / Society / Building Name"
          value={buildingName}
          onChangeText={setBuildingName}
          placeholder="e.g. Signature Towers, My Home Bhooja"
        />

        <AppInput
          label="Nearby Landmark (Optional)"
          value={landmark}
          onChangeText={setLandmark}
          placeholder="e.g. Opposite Metro Pillar 14 / Near Axis Bank"
        />

        {/* Address Label Selection */}
        <View style={styles.labelSection}>
          <AppText variant="caption" weight="bold" color={colors.textPrimary} style={styles.fieldLabel}>
            Save Address As
          </AppText>
          <View style={styles.labelRow}>
            {ADDRESS_LABELS.map((item) => {
              const isSelected = selectedLabel === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedLabel(item.id)}
                  style={[
                    styles.labelPill,
                    isSelected ? styles.labelPillSelected : styles.labelPillUnselected,
                  ]}
                  hitSlop={6}
                >
                  <AppIcon
                    name={item.iconName}
                    size={14}
                    color={isSelected ? '#FFFFFF' : colors.textPrimary}
                  />
                  <AppText
                    variant="caption"
                    weight={isSelected ? 'bold' : 'medium'}
                    color={isSelected ? '#FFFFFF' : colors.textPrimary}
                    style={{ marginLeft: 6 }}
                  >
                    {item.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Toggle: Ordering for someone else */}
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
              Ordering for someone else?
            </AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              Delivery rider will contact the recipient directly
            </AppText>
          </View>
          <Switch
            value={isOrderingForOther}
            onValueChange={setIsOrderingForOther}
            trackColor={{ false: '#E2E8F0', true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Recipient Details (when toggled on) */}
        {isOrderingForOther && (
          <View style={styles.recipientBox}>
            <AppInput
              label="Recipient Name *"
              value={receiverName}
              onChangeText={(val) => {
                setReceiverName(val);
                if (errors.receiverName) setErrors({ ...errors, receiverName: null });
              }}
              placeholder="e.g. Rahul Sharma"
              error={errors.receiverName}
            />
            <AppInput
              label="Recipient 10-Digit Mobile Number *"
              value={receiverPhone}
              onChangeText={(val) => {
                setReceiverPhone(val);
                if (errors.receiverPhone) setErrors({ ...errors, receiverPhone: null });
              }}
              placeholder="Enter 10-digit mobile number"
              keyboardType="phone-pad"
              maxLength={10}
              error={errors.receiverPhone}
            />
          </View>
        )}

        {/* Delivery Instructions */}
        <AppInput
          label="Delivery Instructions (Optional)"
          value={deliveryInstructions}
          onChangeText={setDeliveryInstructions}
          placeholder="e.g. Leave with security guard / Don't ring bell"
        />

        {/* Set as Default Address */}
        <View style={styles.defaultToggleRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
              Set as Default Address
            </AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              Use this address automatically for future orders
            </AppText>
          </View>
          <Switch
            value={isDefault}
            onValueChange={setIsDefault}
            trackColor={{ false: '#E2E8F0', true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  headerTitles: {
    flex: 1,
  },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  pinnedIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  pinnedTextCol: {
    flex: 1,
  },
  formSection: {
    backgroundColor: colors.cardBackground,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  labelSection: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  fieldLabel: {
    marginBottom: spacing.xs + 2,
  },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  labelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  labelPillUnselected: {
    borderColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  labelPillSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillIcon: {
    marginRight: spacing.xs,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: spacing.md,
    borderRadius: radius.lg,
    marginVertical: spacing.sm,
  },
  recipientBox: {
    backgroundColor: '#F1F5F9',
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.sm,
  },
  defaultToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: spacing.md,
    borderRadius: radius.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

