/**
 * Add / Edit Address Screen
 * Supports creating new address or editing existing address in customer address book.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert, Switch } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppInput, AppIcon, PrimaryButton, SecondaryButton } from '../components';
import addressRepository from '../repositories/addressRepository';
import addressService from '../services/address';
import useCustomerStore from '../store/useCustomerStore';

const LABELS = ['Home', 'Office', 'Friend & Family', 'Other'];

const HYDERABAD_AREAS = [
  { area: 'Madhapur', lat: 17.4483, lng: 78.3915, pincode: '500081' },
  { area: 'HITEC City', lat: 17.4401, lng: 78.3809, pincode: '500081' },
  { area: 'Jubilee Hills', lat: 17.4319, lng: 78.4073, pincode: '500033' },
  { area: 'Gachibowli', lat: 17.4401, lng: 78.3489, pincode: '500032' },
  { area: 'Banjara Hills', lat: 17.4156, lng: 78.4357, pincode: '500034' },
  { area: 'Kondapur', lat: 17.4699, lng: 78.3578, pincode: '500084' },
];

export default function AddressEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEditing = !!id;

  const { updateSavedAddress, addSavedAddress, savedAddresses, customer } = useCustomerStore();

  const [label, setLabel] = useState('Home');
  const [houseNumber, setHouseNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [landmark, setLandmark] = useState('');
  const [area, setArea] = useState('Madhapur');
  const [city, setCity] = useState('Hyderabad');
  const [pincode, setPincode] = useState('500081');
  const [isOrderingForOther, setIsOrderingForOther] = useState(false);
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isEditing) {
      addressRepository.getAddressById(id).then((addr) => {
        if (addr) {
          setLabel(addr.label || 'Home');
          setHouseNumber(addr.houseNumber || addr.flat || '');
          setFloor(addr.floor || '');
          setBuildingName(addr.buildingName || addr.building || '');
          setLandmark(addr.landmark || '');
          setArea(addr.area || 'Madhapur');
          setCity(addr.city || 'Hyderabad');
          setPincode(addr.pincode || '500081');
          if (addr.receiverName || addr.receiverPhone) {
            setIsOrderingForOther(true);
            setReceiverName(addr.receiverName || '');
            setReceiverPhone(addr.receiverPhone || '');
          }
          setDeliveryInstructions(addr.deliveryInstructions || '');
          setIsDefault(!!addr.isDefault);
        }
      });
    }
  }, [id]);

  const handleSelectArea = (item) => {
    setArea(item.area);
    setPincode(item.pincode);
  };

  const handleSave = async () => {
    setErrorMsg('');

    if (!isEditing && savedAddresses && savedAddresses.length >= 10) {
      setErrorMsg('Maximum limit of 10 saved addresses reached. Please delete an older address.');
      return;
    }

    if (!houseNumber.trim()) {
      setErrorMsg('Please enter house/flat or door number.');
      return;
    }
    if (!buildingName.trim()) {
      setErrorMsg('Please enter building, society or apartment name.');
      return;
    }
    if (!area.trim()) {
      setErrorMsg('Please specify area/neighborhood.');
      return;
    }
    if (!pincode.trim() || !/^\d{6}$/.test(pincode.trim())) {
      setErrorMsg('Please enter a valid 6-digit Hyderabad pincode.');
      return;
    }

    if (isOrderingForOther) {
      if (!receiverName.trim()) {
        setErrorMsg('Please enter recipient name.');
        return;
      }
      const cleanPhone = receiverPhone.replace(/\D/g, '');
      if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
        setErrorMsg('Please enter a valid 10-digit Indian recipient mobile number.');
        return;
      }
    }

    // Resolve coordinates from selected area preset or default
    const matched = HYDERABAD_AREAS.find((a) => a.area.toLowerCase() === area.toLowerCase());
    const lat = matched ? matched.lat : 17.4483;
    const lng = matched ? matched.lng : 78.3915;

    setIsSaving(true);
    const formattedAddress = `${houseNumber.trim()}${floor ? ', ' + floor.trim() : ''}${
      buildingName ? ', ' + buildingName.trim() : ''
    }${landmark ? ', Near ' + landmark.trim() : ''}, ${area.trim()}, Hyderabad - ${pincode.trim()}`;

    const payload = {
      label,
      flat: houseNumber.trim(),
      houseNumber: houseNumber.trim(),
      floor: floor.trim(),
      building: buildingName.trim(),
      buildingName: buildingName.trim(),
      landmark: landmark.trim(),
      area: area.trim(),
      city: 'Hyderabad',
      pincode: pincode.trim(),
      receiverName: isOrderingForOther ? receiverName.trim() : '',
      receiverPhone: isOrderingForOther ? receiverPhone.replace(/\D/g, '') : '',
      deliveryInstructions: deliveryInstructions.trim(),
      isDefault,
      latitude: lat,
      longitude: lng,
      lat,
      lng,
      formattedAddress,
    };

    let result;
    if (isEditing) {
      result = await addressRepository.updateAddress(id, payload);
      try {
        await addressService.updateAddress(customer?.id || 'default', id, payload);
      } catch (_) {}
    } else {
      result = await addressRepository.addAddress(payload);
      try {
        await addressService.addAddress(customer?.id || 'default', payload);
      } catch (_) {}
    }
    setIsSaving(false);

    if (result.success) {
      if (isEditing) {
        updateSavedAddress(result.address);
      } else {
        addSavedAddress(result.address);
      }
      router.back();
    } else {
      setErrorMsg(result.error || 'Failed to save address.');
    }
  };

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={18} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          {isEditing ? 'Edit Address' : 'Add Delivery Address'}
        </AppText>
        <View style={{ width: 50 }} />
      </View>

      {/* Error Message */}
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 5 }}>
            {errorMsg}
          </AppText>
        </View>
      ) : null}

      {/* Address Form Card */}
      <View style={styles.formCard}>
        {/* Label Selector */}
        <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.sectionLabel}>
          ADDRESS LABEL
        </AppText>
        <View style={styles.labelGroup}>
          {LABELS.map((item) => {
            const isSelected = label === item;
            const iconName = item === 'Home' ? 'home' : item === 'Work' ? 'briefcase' : 'map-pin';
            return (
              <Pressable
                key={item}
                onPress={() => setLabel(item)}
                style={[styles.labelBtn, isSelected && styles.labelBtnSelected]}
              >
                <AppIcon
                  name={iconName}
                  size={14}
                  color={isSelected ? colors.surface : colors.primary}
                />
                <AppText
                  variant="body"
                  weight={isSelected ? 'bold' : 'medium'}
                  color={isSelected ? colors.surface : colors.textPrimary}
                  style={{ marginLeft: 6 }}
                >
                  {item}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {/* Input Fields */}
        <AppInput
          label="House / Flat / Block No. *"
          value={houseNumber}
          onChangeText={(txt) => {
            setHouseNumber(txt);
            setErrorMsg('');
          }}
          placeholder="e.g. Flat 402, Block B"
          containerStyle={styles.inputSpacing}
        />

        <AppInput
          label="Floor (Optional)"
          value={floor}
          onChangeText={(txt) => {
            setFloor(txt);
            setErrorMsg('');
          }}
          placeholder="e.g. 4th Floor"
          containerStyle={styles.inputSpacing}
        />

        <AppInput
          label="Building / Society / Apartment Name *"
          value={buildingName}
          onChangeText={(txt) => {
            setBuildingName(txt);
            setErrorMsg('');
          }}
          placeholder="e.g. Signature Towers"
          containerStyle={styles.inputSpacing}
        />

        <AppInput
          label="Nearby Landmark (Optional)"
          value={landmark}
          onChangeText={setLandmark}
          placeholder="e.g. Near Image Gardens / Metro Pillar"
          containerStyle={styles.inputSpacing}
        />

        {/* Toggle: Ordering for someone else */}
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
              Ordering for someone else?
            </AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              Rider will contact recipient directly
            </AppText>
          </View>
          <Switch
            value={isOrderingForOther}
            onValueChange={setIsOrderingForOther}
            trackColor={{ false: '#E2E8F0', true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {isOrderingForOther && (
          <View style={styles.recipientBox}>
            <AppInput
              label="Recipient Name *"
              value={receiverName}
              onChangeText={(txt) => {
                setReceiverName(txt);
                setErrorMsg('');
              }}
              placeholder="e.g. Rahul Sharma"
              containerStyle={styles.inputSpacing}
            />
            <AppInput
              label="Recipient 10-Digit Mobile Number *"
              value={receiverPhone}
              onChangeText={(txt) => {
                setReceiverPhone(txt);
                setErrorMsg('');
              }}
              placeholder="e.g. 9876543210"
              keyboardType="phone-pad"
              maxLength={10}
              containerStyle={styles.inputSpacing}
            />
          </View>
        )}

        {/* Locality Quick Selection */}
        <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.sectionLabel}>
          POPULAR HYDERABAD LOCALITIES
        </AppText>
        <View style={styles.localityWrap}>
          {HYDERABAD_AREAS.map((item) => (
            <Pressable
              key={item.area}
              onPress={() => handleSelectArea(item)}
              style={[styles.localityChip, area === item.area && styles.localityChipSelected]}
            >
              <AppText
                variant="caption"
                weight={area === item.area ? 'bold' : 'medium'}
                color={area === item.area ? colors.warmIvory : colors.textPrimary}
              >
                {item.area}
              </AppText>
            </Pressable>
          ))}
        </View>

        <View style={styles.rowInputs}>
          <AppInput
            label="Area / Neighborhood *"
            value={area}
            onChangeText={(txt) => {
              setArea(txt);
              setErrorMsg('');
            }}
            placeholder="e.g. Madhapur"
            containerStyle={[styles.inputSpacing, { flex: 1.2 }]}
          />

          <AppInput
            label="Pincode *"
            value={pincode}
            onChangeText={(txt) => {
              setPincode(txt);
              setErrorMsg('');
            }}
            placeholder="500081"
            keyboardType="number-pad"
            maxLength={6}
            containerStyle={[styles.inputSpacing, { flex: 0.8 }]}
          />
        </View>

        <AppInput
          label="Delivery Instructions (Optional)"
          value={deliveryInstructions}
          onChangeText={setDeliveryInstructions}
          placeholder="e.g. Leave with guard / Ring bell once"
          containerStyle={styles.inputSpacing}
        />

        {/* Default Checkbox */}
        <Pressable
          onPress={() => setIsDefault(!isDefault)}
          style={styles.defaultCheckRow}
        >
          <View style={[styles.checkbox, isDefault && styles.checkboxActive]}>
            {isDefault ? <AppIcon name="check" size={12} color="#FFFFFF" /> : null}
          </View>
          <AppText variant="body" weight="medium" color={colors.textPrimary}>
            Set as default delivery address
          </AppText>
        </Pressable>
      </View>

      {/* Save Button */}
      <View style={styles.actionsContainer}>
        <PrimaryButton
          title={isSaving ? 'Saving Address...' : isEditing ? 'Update Address' : 'Save Address'}
          onPress={handleSave}
          disabled={isSaving}
          style={styles.saveBtn}
        />
        <SecondaryButton
          title="Cancel"
          onPress={() => router.back()}
          variant="outline"
        />
      </View>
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
  errorBanner: {
    backgroundColor: colors.errorLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  formCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  labelGroup: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  labelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.xs,
  },
  labelBtnSelected: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  labelIcon: {
    fontSize: 16,
  },
  inputSpacing: {
    marginBottom: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
  },
  recipientBox: {
    backgroundColor: '#F1F5F9',
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
  },
  localityWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  localityChip: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  localityChipSelected: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  defaultCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
    paddingVertical: spacing.xs,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  actionsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  saveBtn: {
    width: '100%',
  },
});

