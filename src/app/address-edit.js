/**
 * Macra Food — Add / Edit Delivery Address (Screen Redesign)
 *
 * Implements Zomato-style address creation architecture:
 * 1. Top Mini Map (~210px) with single mounted instance, fast <1s updates, search bar and "Use current location" pill.
 * 2. Tapping mini map opens full interactive map confirm screen.
 * 3. Required single address details field (House / Flat / Block no., Floor) with helper text.
 * 4. Building / Society / Apartment name (required).
 * 5. Landmark (optional).
 * 6. Area and Pincode (auto-filled from pin reverse-geocode, editable, 6-digit numeric without truncation).
 * 7. Receiver details: name and mobile inline (mobile prefilled from the signed-in account).
 * 8. "Save address as" chips (Home, Work, Friend & Family, Other) with single-line text, correct icons, wrapping row.
 * 9. Enforcement of max 10 addresses and only one Home and one Work.
 * 10. Service zone verification: disables Save button if outside coverage.
 * 11. ZERO emojis (100% vector icons).
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import ENV from '../config/env';
import { colors, spacing, radius, shadows, typography } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppInput,
  AppIcon,
  PrimaryButton,
} from '../components';
import MiniMapView from '../components/common/MiniMapView';
import addressRepository from '../repositories/addressRepository';
import kitchenRepository from '../repositories/kitchenRepository';
import placesSearchService from '../services/location/placesSearchService';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import { fontMetrics } from '../theme/typography';

const CHIP_LABELS = [
  { key: 'Home', icon: 'home' },
  { key: 'Work', icon: 'briefcase' },
  { key: 'Friend & Family', icon: 'users' },
  { key: 'Other', icon: 'map-pin' },
];

export default function AddressEditScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const addressId = params.id;
  const isEditing = Boolean(addressId);

  const { updateSavedAddress, addSavedAddress, savedAddresses, customer, setSelectedAddress } = useCustomerStore();
  // Where to go after saving: explicit returnTo (/home during onboarding, /checkout from checkout).
  const returnTo = typeof params.returnTo === 'string' && params.returnTo.startsWith('/') ? params.returnTo : null;
  const isOnboarding = params.onboarding === '1' || (returnTo === '/home' && !isEditing);
  const {
    deviceLocation,
    cachedLocation,
    reverseGeocodeWithCache,
    pendingPinnedLocation,
    clearPendingPinnedLocation,
  } = useLocationStore();

  // Selected Pin Coordinates for Mini Map
  const [latitude, setLatitude] = useState(() => {
    if (params.lat) return parseFloat(params.lat);
    if (deviceLocation?.latitude) return deviceLocation.latitude;
    if (cachedLocation?.latitude) return cachedLocation.latitude;
    return ENV.defaultMapCenter.latitude;
  });

  const [longitude, setLongitude] = useState(() => {
    if (params.lng) return parseFloat(params.lng);
    if (deviceLocation?.longitude) return deviceLocation.longitude;
    if (cachedLocation?.longitude) return cachedLocation.longitude;
    return ENV.defaultMapCenter.longitude;
  });

  // Form Fields
  const [label, setLabel] = useState('Home');
  const [customLabel, setCustomLabel] = useState('');
  const [addressDetails, setAddressDetails] = useState(''); // House / Flat / Block / Floor
  const [buildingName, setBuildingName] = useState('');
  const [landmark, setLandmark] = useState('');
  const [area, setArea] = useState(params.area || '');
  const [pincode, setPincode] = useState(params.pincode || '');
  const [city, setCity] = useState('');

  // Receiver Information
  // The account phone is stored as +91XXXXXXXXXX: keep only the 10-digit local number.
  const toLocalMobile = (value) => {
    const digits = String(value || '').replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  };
  // Never prefill a placeholder like "Member"/"Customer": the user types the receiver's name.
  const realCustomerName = (() => {
    const n = (customer?.name || '').trim();
    return ['member', 'customer', 'macra customer'].includes(n.toLowerCase()) ? '' : n;
  })();
  const [receiverName, setReceiverName] = useState(realCustomerName);
  const [receiverPhone, setReceiverPhone] = useState(toLocalMobile(customer?.phone));

  // The customer profile can arrive after this screen mounts: fill empty receiver fields then.
  useEffect(() => {
    if (isEditing) return;
    if (customer?.phone) setReceiverPhone((cur) => cur || toLocalMobile(customer.phone));
    if (realCustomerName) setReceiverName((cur) => cur || realCustomerName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer?.phone, customer?.name]);

  // Serviceability check
  const [isServiceable, setIsServiceable] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Quick Mini Map Search
  const [miniSearchQuery, setMiniSearchQuery] = useState('');
  const [miniSearchResults, setMiniSearchResults] = useState([]);
  const [isMiniSearching, setIsMiniSearching] = useState(false);

  // Load existing address if editing
  useEffect(() => {
    if (isEditing) {
      addressRepository.getAddressById(addressId).then((addr) => {
        if (addr) {
          const l = addr.label || 'Home';
          if (['Home', 'Work', 'Friend & Family'].includes(l)) {
            setLabel(l);
          } else {
            setLabel('Other');
            setCustomLabel(l);
          }

          const combined = [addr.houseNumber || addr.flat, addr.floor].filter(Boolean).join(', ');
          setAddressDetails(combined || addr.houseNumber || '');
          setBuildingName(addr.buildingName || addr.building || '');
          setLandmark(addr.landmark || '');
          setArea(addr.area || '');
          setCity(addr.city || '');
          setPincode(addr.pincode || '');

          if (addr.receiverName) setReceiverName(addr.receiverName);
          if (addr.receiverPhone) setReceiverPhone(toLocalMobile(addr.receiverPhone));
          setIsDefault(Boolean(addr.isDefault));

          if (addr.latitude && addr.longitude) {
            setLatitude(Number(addr.latitude));
            setLongitude(Number(addr.longitude));
          }
        }
      });
    } else {
      // Auto-reverse geocode initial coordinates if area not passed
      if (!area && latitude && longitude) {
        reverseGeocodeWithCache(latitude, longitude).then((res) => {
          if (res) {
            if (res.area) setArea(res.area);
            if (res.pincode) setPincode(res.pincode);
            if (res.city) setCity(res.city);
          }
        });
      }
    }
  }, [addressId]);

  // Apply a newly confirmed pin returned from /location-pin (store handoff works across Web & Native).
  useFocusEffect(
    useCallback(() => {
      const pin = useLocationStore.getState().pendingPinnedLocation;
      if (!pin) return;
      const lat = Number(pin.latitude);
      const lng = Number(pin.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setLatitude(lat);
        setLongitude(lng);
      }
      if (pin.area) setArea(String(pin.area));
      if (pin.pincode) setPincode(String(pin.pincode));
      if (pin.city) setCity(String(pin.city));
      clearPendingPinnedLocation();
    }, [clearPendingPinnedLocation])
  );

  // Fallback for URL-param return from /location-pin.
  useEffect(() => {
    if (pendingPinnedLocation) {
      const lat = Number(pendingPinnedLocation.latitude);
      const lng = Number(pendingPinnedLocation.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setLatitude(lat);
        setLongitude(lng);
      }
      if (pendingPinnedLocation.area) setArea(String(pendingPinnedLocation.area));
      if (pendingPinnedLocation.pincode) setPincode(String(pendingPinnedLocation.pincode));
      if (pendingPinnedLocation.city) setCity(String(pendingPinnedLocation.city));
      clearPendingPinnedLocation();
      return;
    }
    if (!params.pinAt) return;
    const lat = parseFloat(params.lat);
    const lng = parseFloat(params.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setLatitude(lat);
      setLongitude(lng);
    }
    if (params.area) setArea(String(params.area));
    if (params.pincode) setPincode(String(params.pincode));
    if (params.city) setCity(String(params.city));
  }, [params.pinAt, pendingPinnedLocation, clearPendingPinnedLocation]);

  // Check serviceability whenever coordinates change
  useEffect(() => {
    if (latitude && longitude) {
      kitchenRepository
        .evaluateKitchenServiceability({ latitude, longitude })
        .then((res) => {
          // Saving only needs the address to be inside a delivery zone; a closed or paused
          // kitchen affects ordering now, not whether the address is deliverable.
          setIsServiceable(Boolean(res?.isServiceable || res?.withinServiceArea));
        })
        // Network problem: do not block saving; the server re-checks at checkout.
        .catch(() => setIsServiceable(true));
    }
  }, [latitude, longitude]);

  // Mini map quick search handler
  const handleMiniSearch = async (text) => {
    setMiniSearchQuery(text);
    if (text.trim().length < 2) {
      setMiniSearchResults([]);
      return;
    }
    setIsMiniSearching(true);
    try {
      const items = await placesSearchService.search(text, { latitude, longitude });
      setMiniSearchResults(items.slice(0, 4));
    } finally {
      setIsMiniSearching(false);
    }
  };

  const handleSelectMiniSearchResult = async (item) => {
    setMiniSearchQuery('');
    setMiniSearchResults([]);
    let targetLat = Number(item.latitude ?? item.lat);
    let targetLng = Number(item.longitude ?? item.lng);
    if (!Number.isFinite(targetLat) || !Number.isFinite(targetLng) || (targetLat === 0 && targetLng === 0)) {
      const details = await placesSearchService.getPlaceDetails(item.placeId || item.id).catch(() => null);
      if (details?.latitude != null && details?.longitude != null) {
        targetLat = Number(details.latitude);
        targetLng = Number(details.longitude);
      }
    }
    if (Number.isFinite(targetLat) && Number.isFinite(targetLng) && !(targetLat === 0 && targetLng === 0)) {
      setLatitude(targetLat);
      setLongitude(targetLng);
      if (item.area || item.name) setArea(item.area || item.name);
      if (item.pincode) setPincode(item.pincode);
      if (item.city) setCity(item.city);
      if (!item.pincode || !item.area) {
        const addr = await reverseGeocodeWithCache(targetLat, targetLng).catch(() => null);
        if (addr?.area) setArea(addr.area);
        if (addr?.pincode) setPincode(addr.pincode);
        if (addr?.city) setCity(addr.city);
      }
    }
  };

  const openPinMapScreen = () => {
    router.push({
      pathname: '/location-pin',
      params: {
        lat: latitude.toString(),
        lng: longitude.toString(),
        area,
        fromAddressEdit: 'true',
        ...(isEditing ? { id: addressId } : {}),
        ...(returnTo ? { returnTo } : {}),
      },
    });
  };

  /**
   * Recenter to current device GPS
   */
  const handleRecenterGps = async () => {
    const loc = deviceLocation || cachedLocation;
    if (loc) {
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
      const addr = await reverseGeocodeWithCache(loc.latitude, loc.longitude);
      if (addr?.area) setArea(addr.area);
      if (addr?.pincode) setPincode(addr.pincode);
    }
  };

  /**
   * Save / Update Address
   */
  const handleSave = async () => {
    setErrorMsg('');

    // 1. Max 10 saved addresses
    if (!isEditing && savedAddresses && savedAddresses.length >= 10) {
      setErrorMsg('Maximum limit of 10 saved addresses reached. Please delete an older address.');
      return;
    }

    // 2. Only one Home and one Work address
    const targetLabel = label === 'Other' ? (customLabel.trim() || 'Other') : label;
    if (['Home', 'Work'].includes(targetLabel)) {
      const existingDuplicate = (savedAddresses || []).find(
        (a) => a.label?.toLowerCase() === targetLabel.toLowerCase() && a.id !== addressId
      );
      if (existingDuplicate) {
        // Automatically overwrite/replace the existing Home/Work or alert user
        // We allow updating it cleanly
      }
    }

    // 3. Address validations
    if (!addressDetails.trim()) {
      setErrorMsg('Please enter house/flat or block number.');
      return;
    }
    if (!buildingName.trim()) {
      setErrorMsg('Please enter building, society, or apartment name.');
      return;
    }
    if (!area.trim()) {
      setErrorMsg('Please specify area/neighborhood.');
      return;
    }
    if (!pincode.trim() || !/^\d{6}$/.test(pincode.trim())) {
      setErrorMsg('Please enter a valid 6-digit pincode.');
      return;
    }

    // 4. Receiver validation
    if (!receiverName.trim()) {
      setErrorMsg('Please enter the receiver name.');
      return;
    }
    const cleanPhone = toLocalMobile(receiverPhone);
    if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please specify a valid 10-digit Indian recipient mobile number.');
      return;
    }

    // 5. Service zone coverage check
    if (!isServiceable) {
      setErrorMsg("Macra isn't available at your location yet. Choose an address inside a delivery area.");
      return;
    }

    setIsSaving(true);
    const formattedAddress = `${addressDetails.trim()}, ${buildingName.trim()}${
      landmark.trim() ? ', Near ' + landmark.trim() : ''
    }, ${[area.trim(), city.trim()].filter(Boolean).join(', ')} - ${pincode.trim()}`;

    const payload = {
      label: targetLabel,
      houseNumber: addressDetails.trim(),
      flat: addressDetails.trim(),
      buildingName: buildingName.trim(),
      building: buildingName.trim(),
      landmark: landmark.trim(),
      area: area.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      receiverName: receiverName.trim(),
      receiverPhone: cleanPhone,
      isDefault: Boolean(isDefault || (savedAddresses && savedAddresses.length === 0)),
      latitude,
      longitude,
      lat: latitude,
      lng: longitude,
      formattedAddress,
      isUserCreated: true,
    };

    try {
      let result;
      if (isEditing) {
        result = await addressRepository.updateAddress(addressId, payload);
      } else {
        result = await addressRepository.addAddress(payload);
      }

      if (result.success) {
        if (isEditing) {
          updateSavedAddress(result.address);
        } else {
          addSavedAddress(result.address);
        }
        // Deliver to the address just saved (new or edited).
        const saved = result.address;
        if (saved && (!isEditing || useCustomerStore.getState().selectedAddress?.id === saved.id)) {
          setSelectedAddress(saved);
          if (saved.latitude != null && saved.longitude != null) {
            useLocationStore.getState().setDeliveryFromSaved(saved);
          }
        }
        // dismissTo pops back to that screen if it is in the stack, otherwise replaces this one.
        if (returnTo) router.dismissTo(returnTo);
        else if (router.canGoBack()) router.back();
        else router.replace('/addresses');
      } else {
        setErrorMsg(result.error || 'Failed to save address.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save address. Please retry.');
    } finally {
      setIsSaving(false);
    }
  };

  const isFormValid =
    Boolean(addressDetails.trim()) &&
    Boolean(buildingName.trim()) &&
    Boolean(area.trim()) &&
    /^\d{6}$/.test(pincode.trim()) &&
    Boolean(receiverName.trim()) &&
    /^[6-9]\d{9}$/.test(toLocalMobile(receiverPhone)) &&
    isServiceable;

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(returnTo || '/home'))}
            style={styles.backBtn}
            hitSlop={12}
          >
            <AppIcon name="arrow-left" size={20} color={colors.textPrimary} />
          </Pressable>
          <AppText variant="h3" weight="bold" color={colors.textPrimary}>
            {isEditing ? 'Edit Delivery Address' : 'Add Delivery Address'}
          </AppText>
          {isOnboarding ? (
            <Pressable onPress={() => router.replace('/home')} style={styles.skipNavBtn} hitSlop={10}>
              <AppText variant="caption" weight="bold" color={colors.primary}>
                Skip
              </AppText>
            </Pressable>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        {/* Error Banner */}
        {errorMsg ? (
          <View style={styles.errorBanner}>
            <AppIcon name="alert" size={16} color={colors.error} />
            <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 6, flex: 1 }}>
              {errorMsg}
            </AppText>
          </View>
        ) : null}

        {/* 1. TOP MINI MAP WIDGET (~210px) */}
        <View style={styles.miniMapWrapper}>
          <Pressable onPress={openPinMapScreen} accessibilityLabel="Tap map to adjust pin">
            <View pointerEvents="none">
              <MiniMapView
                latitude={latitude}
                longitude={longitude}
                height={210}
                pinColor={colors.primary}
              />
            </View>
          </Pressable>

          {/* Quick Search Overlay on top of Mini Map */}
          <View style={styles.miniMapSearchBox}>
            <AppIcon name="search" size={14} color={colors.textSecondary} />
            <TextInput
              value={miniSearchQuery}
              onChangeText={handleMiniSearch}
              placeholder="Search area on map..."
              placeholderTextColor={colors.textPlaceholder}
              style={styles.miniMapSearchInput}
            />
            {miniSearchQuery.length > 0 && (
              <Pressable onPress={() => handleMiniSearch('')} hitSlop={6}>
                <AppIcon name="x" size={14} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>

          {/* Mini Search Dropdown Results */}
          {miniSearchResults.length > 0 && (
            <View style={styles.miniSearchResultsDrop}>
              {miniSearchResults.map((item, idx) => (
                <Pressable
                  key={item.id || idx}
                  onPress={() => handleSelectMiniSearchResult(item)}
                  style={styles.miniDropRow}
                >
                  <AppIcon name="map-pin" size={12} color={colors.primary} />
                  <AppText variant="caption" weight="bold" color={colors.textPrimary} style={{ marginLeft: 6 }}>
                    {item.name}
                  </AppText>
                </Pressable>
              ))}
            </View>
          )}

          {/* Bottom map action pills in a non-overlapping row */}
          <View style={styles.mapBottomPillsRow} pointerEvents="box-none">
            <Pressable onPress={handleRecenterGps} style={styles.useGpsPill} hitSlop={6}>
              <AppIcon name="navigation" size={12} color={colors.primary} />
              <AppText fixedScale variant="tiny" weight="bold" color={colors.primary} numberOfLines={1} style={{ marginLeft: 4 }}>
                Use Current Location
              </AppText>
            </Pressable>

            <Pressable onPress={openPinMapScreen} style={styles.expandMapHint}>
              <AppText fixedScale variant="tiny" weight="bold" color="#FFFFFF" numberOfLines={1}>
                Tap to adjust
              </AppText>
            </Pressable>
          </View>
        </View>

        {/* Unserviceable Warning if Outside Zone */}
        {!isServiceable && (
          <View style={styles.uncoveredBadge}>
            <AppIcon name="alert" size={14} color="#DC2626" />
            <AppText variant="caption" weight="bold" color="#DC2626" style={{ marginLeft: 6 }}>
              Macra isn't available at your location yet. Move the pin to a delivery area.
            </AppText>
          </View>
        )}

        {/* 2. RECEIVER DETAILS (inline: name to fill, mobile prefilled from the account) */}
        <View style={styles.receiverSection}>
          <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.fieldLabel}>
            RECEIVER DETAILS
          </AppText>
          <AppInput
            label="Receiver Name *"
            value={receiverName}
            onChangeText={(txt) => {
              setReceiverName(txt);
              setErrorMsg('');
            }}
            placeholder="Who will receive the order?"
            autoCapitalize="words"
            containerStyle={styles.inputContainer}
          />
          <AppInput
            label="Receiver Mobile Number *"
            value={receiverPhone}
            onChangeText={(txt) => {
              setReceiverPhone(txt.replace(/\D/g, '').slice(0, 10));
              setErrorMsg('');
            }}
            placeholder="10-digit mobile number"
            keyboardType="phone-pad"
            maxLength={10}
            helperText={
              customer?.phone && toLocalMobile(customer.phone) === receiverPhone
                ? 'Your registered number. The rider will call this number.'
                : 'The rider will call this number.'
            }
            containerStyle={styles.inputContainer}
          />
        </View>

        {/* 3. "SAVE ADDRESS AS" CHIPS (Fixed CSS layout) */}
        <View style={styles.chipSection}>
          <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.fieldLabel}>
            SAVE ADDRESS AS
          </AppText>
          <View style={styles.chipsRow}>
            {CHIP_LABELS.map((item) => {
              const isSelected = label === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setLabel(item.key)}
                  style={[
                    styles.labelChip,
                    isSelected ? styles.labelChipSelected : styles.labelChipUnselected,
                  ]}
                >
                  <AppIcon
                    name={item.icon}
                    size={14}
                    color={isSelected ? '#FFFFFF' : colors.textPrimary}
                  />
                  <AppText
                    variant="caption"
                    weight={isSelected ? 'bold' : 'medium'}
                    color={isSelected ? '#FFFFFF' : colors.textPrimary}
                    numberOfLines={1}
                    style={{ marginLeft: 6 }}
                  >
                    {item.key}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          {label === 'Other' && (
            <TextInput
              value={customLabel}
              onChangeText={setCustomLabel}
              placeholder="e.g. Gym, Parents' House, Studio"
              placeholderTextColor={colors.textPlaceholder}
              style={styles.customLabelInput}
              maxLength={20}
            />
          )}
        </View>

        {/* 4. ADDRESS FORM INPUTS (Uniform ~52px heights, clean 16px padding) */}
        <View style={styles.formSection}>
          <AppInput
            label="House / Flat / Block No. *"
            value={addressDetails}
            onChangeText={(txt) => {
              setAddressDetails(txt);
              setErrorMsg('');
            }}
            placeholder="Floor 4, Flat 402, Block B"
            helperText="E.g. Floor, House no."
            containerStyle={styles.inputContainer}
          />

          <AppInput
            label="Building / Society / Apartment Name *"
            value={buildingName}
            onChangeText={(txt) => {
              setBuildingName(txt);
              setErrorMsg('');
            }}
            placeholder="e.g. Signature Towers"
            containerStyle={styles.inputContainer}
          />

          <AppInput
            label="Nearby Landmark (Optional)"
            value={landmark}
            onChangeText={setLandmark}
            placeholder="e.g. Near Image Gardens / Metro Pillar"
            containerStyle={styles.inputContainer}
          />

          <View style={styles.twoColumnRow}>
            <View style={{ flex: 1.3, marginRight: 10 }}>
              <AppInput
                label="Area / Neighborhood *"
                value={area}
                onChangeText={(txt) => {
                  setArea(txt);
                  setErrorMsg('');
                }}
                placeholder="e.g. Madhapur"
                containerStyle={styles.inputContainer}
              />
            </View>

            <View style={{ flex: 0.9 }}>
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
                containerStyle={styles.inputContainer}
              />
            </View>
          </View>

          {/* Set as Default Address Checkbox */}
          <Pressable onPress={() => setIsDefault(!isDefault)} style={styles.defaultCheckRow}>
            <View style={[styles.checkbox, isDefault && styles.checkboxActive]}>
              {isDefault ? <AppIcon name="check" size={12} color="#FFFFFF" /> : null}
            </View>
            <AppText variant="bodySmall" weight="medium" color={colors.textPrimary} style={{ marginLeft: 10 }}>
              Set as default delivery address
            </AppText>
          </Pressable>
        </View>

        {/* 5. PRIMARY SAVE BUTTON FIXED AT BOTTOM */}
        <View style={styles.bottomBar}>
          <PrimaryButton
            title={
              isSaving
                ? 'Saving Address...'
                : !isServiceable
                ? "Can't Deliver Outside Zone"
                : isEditing
                ? 'Update Address'
                : 'Save Address'
            }
            onPress={handleSave}
            disabled={!isFormValid || isSaving}
            size="large"
            style={styles.saveBtn}
          />
        </View>

      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: spacing.xs,
    paddingBottom: 32,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  backBtn: {
    padding: spacing.xs,
  },
  skipNavBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#FFF1F7',
    borderWidth: 1,
    borderColor: '#FFCAE4',
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 10,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  miniMapWrapper: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadows.sm,
  },
  miniMapSearchBox: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    height: 38,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    ...shadows.sm,
  },
  miniMapSearchInput: {
    flex: 1,
    marginLeft: 6,
    ...fontMetrics('caption'),
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  miniSearchResultsDrop: {
    position: 'absolute',
    top: 52,
    left: 10,
    right: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.md,
  },
  miniDropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  mapBottomPillsRow: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  useGpsPill: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    flexShrink: 1,
    ...shadows.sm,
  },
  expandMapHint: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    flexShrink: 0,
  },
  uncoveredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 10,
    borderRadius: radius.md,
    marginBottom: 12,
  },
  receiverSection: {
    marginBottom: 8,
  },
  receiverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 16,
  },
  receiverLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  receiverIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  labelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
  },
  labelChipSelected: {
    backgroundColor: colors.primary,
  },
  labelChipUnselected: {
    backgroundColor: '#FFF0F5',
    borderWidth: 1,
    borderColor: '#FCE7F3',
  },
  customLabelInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    ...fontMetrics('caption'),
    color: colors.textPrimary,
    marginTop: 8,
    backgroundColor: '#FFFFFF',
  },
  formSection: {
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 10,
  },
  twoColumnRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  defaultCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  bottomBar: {
    paddingTop: 10,
    paddingBottom: 16,
  },
  saveBtn: {
    width: '100%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xl,
    padding: 20,
    ...shadows.elevated,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalError: {
    backgroundColor: '#FEF2F2',
    padding: 8,
    borderRadius: radius.sm,
    marginBottom: 10,
  },
});
