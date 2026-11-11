/**
 * Macra Food — Complete Address (Screen 3)
 * Collects complete delivery address details with validation.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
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
import addressService from '../services/address';
import useCustomerStore from '../store/useCustomerStore';

const ADDRESS_LABELS = [
  { id: 'Home', label: 'Home', iconName: 'home' },
  { id: 'Work', label: 'Work', iconName: 'briefcase' },
  { id: 'Friends', label: 'Friends', iconName: 'user' },
  { id: 'Other', label: 'Other', iconName: 'map-pin' },
];

export default function CompleteAddressScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setSelectedAddress, addSavedAddress, customer } = useCustomerStore();

  const area = params.area || 'Madhapur';
  const street = params.street || 'Image Gardens Road';
  const pincode = params.pincode || '500081';
  const latitude = params.lat ? parseFloat(params.lat) : 17.4483;
  const longitude = params.lng ? parseFloat(params.lng) : 78.3915;

  const [houseNumber, setHouseNumber] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [landmark, setLandmark] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('Home');
  const [errors, setErrors] = useState({});

  const handleSubmit = () => {
    const addressData = {
      houseNumber,
      buildingName,
      landmark,
      area,
      city: 'Hyderabad',
      pincode,
    };

    const validation = locationRepository.validateAddress(addressData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});

    const formattedAddress = `${houseNumber.trim()}, ${buildingName.trim()}${
      landmark ? ', Near ' + landmark.trim() : ''
    }, ${area}, Hyderabad - ${pincode}`;

    const fullAddress = {
      id: `addr_${Date.now()}`,
      houseNumber: houseNumber.trim(),
      buildingName: buildingName.trim(),
      landmark: landmark.trim(),
      area,
      city: 'Hyderabad',
      pincode,
      label: selectedLabel,
      deliveryInstructions: '',
      latitude,
      longitude,
      formattedAddress,
      isDefault: true,
    };

    // Store in customer store
    setSelectedAddress(fullAddress);
    addSavedAddress(fullAddress);

    // Save as default in AddressService
    try {
      addressService.addAddress(customer?.id || 'default', {
        label: selectedLabel,
        flat: houseNumber.trim(),
        building: buildingName.trim(),
        landmark: landmark.trim(),
        lat: latitude,
        lng: longitude,
        formattedAddress,
        area,
        city: 'Hyderabad',
        pincode,
        isDefault: true,
      });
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
            {area}, Hyderabad
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {street} • {pincode}
          </AppText>
        </View>
      </View>

      {/* Form Fields */}
      <View style={styles.formSection}>
        <AppText variant="title3" weight="bold" color={colors.forestGreen} style={styles.sectionTitle}>
          Address Details
        </AppText>

        <AppInput
          label="House / Flat / Block / Floor No. *"
          value={houseNumber}
          onChangeText={(val) => {
            setHouseNumber(val);
            if (errors.houseNumber) setErrors({ ...errors, houseNumber: null });
          }}
          placeholder="e.g. Flat 402, 4th Floor, Tower B"
          error={errors.houseNumber}
        />

        <AppInput
          label="Apartment / Society / Street Name *"
          value={buildingName}
          onChangeText={(val) => {
            setBuildingName(val);
            if (errors.buildingName) setErrors({ ...errors, buildingName: null });
          }}
          placeholder="e.g. Signature Towers, Image Gardens Road"
          error={errors.buildingName}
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
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

