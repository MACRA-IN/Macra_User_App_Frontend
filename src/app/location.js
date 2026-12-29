/**
 * Macra Food — Select a Location (Screen 1 Redesign)
 *
 * Implements Zomato-style location selection architecture:
 * 1. Search bar at top with instant clear button (x) and 300ms debounce.
 * 2. "Use current location" quick row with GPS crosshair and chevron.
 * 3. Saved addresses list with label chips (Home, Work, Friend & Family, Other) and receiver details.
 * 4. Live search suggestions with Pin icon, bold name, grey secondary line, and real calculated distance in km.
 * 5. Recent searches list (last 5) when search input is empty.
 * 6. Clean "+ Add Address" button.
 * 7. ZERO emojis (100% vector icons).
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Keyboard,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius, shadows, typography } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
} from '../components';
import placesSearchService from '../services/location/placesSearchService';
import useLocationStore from '../store/useLocationStore';
import useCustomerStore from '../store/useCustomerStore';
import addressRepository from '../repositories/addressRepository';
import { fontMetrics, fontStyle } from '../theme/typography';

export default function SelectLocationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const returnTo = typeof params.returnTo === 'string' && params.returnTo.startsWith('/') ? params.returnTo : '/home';

  const {
    deviceLocation,
    cachedLocation,
    deliveryLocation,
    setDeliveryFromSaved,
    setDeliveryFromDevice,
    startBackgroundAcquisition,
  } = useLocationStore();

  const { savedAddresses, setSavedAddresses } = useCustomerStore();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);
  const [isAcquiringGps, setIsAcquiringGps] = useState(false);

  const debounceTimerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Load initial saved addresses and recent searches
  useEffect(() => {
    setRecentSearches(placesSearchService.getRecentSearches());

    addressRepository.getAddresses().then((addrs) => {
      if (addrs && addrs.length > 0) {
        setSavedAddresses(addrs);
      }
    });

    // Make sure device GPS is primed
    if (!deviceLocation) {
      startBackgroundAcquisition();
    }
  }, []);

  // Live autocomplete search with 300ms debounce
  const handleQueryChange = (text) => {
    setQuery(text);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const clean = text.trim();
    if (clean.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const userCoords = deviceLocation || cachedLocation || null;
        const items = await placesSearchService.search(clean, userCoords);
        setResults(items);
      } catch (_) {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
  };

  const handleClearQuery = () => {
    setQuery('');
    setResults([]);
    setIsSearching(false);
    searchInputRef.current?.focus();
  };

  /**
   * Quick action: "Use current location"
   */
  const handleUseCurrentLocation = async () => {
    setIsAcquiringGps(true);
    try {
      const loc = deviceLocation || cachedLocation;
      if (loc) {
        const addr = await useLocationStore.getState().reverseGeocodeWithCache(loc.latitude, loc.longitude);
        const area = addr?.area || 'Current Location';
        const formattedAddress = addr?.formattedAddress || area;

        useCustomerStore.getState().setSelectedAddress(null);
        useLocationStore.getState().setDeliveryLocation({
          id: 'loc_device_' + Date.now(),
          source: 'device',
          label: 'Current Location',
          area,
          city: addr?.city || '',
          pincode: addr?.pincode || '',
          street: addr?.street || '',
          latitude: loc.latitude,
          longitude: loc.longitude,
          addressLine: formattedAddress,
          formattedAddress,
          accuracyMeters: loc.accuracy,
        });

        showToastAndReturn(`Delivering to ${area}`);
      } else {
        // Trigger fresh background acquisition and return to home
        startBackgroundAcquisition({ forceSyncDelivery: true });
        showToastAndReturn('Finding your current location...');
      }
    } finally {
      setIsAcquiringGps(false);
    }
  };

  /**
   * Select a Saved Address
   */
  const handleSelectSavedAddress = (savedAddr) => {
    setDeliveryFromSaved(savedAddr);
    useCustomerStore.getState().setSelectedAddress(savedAddr);
    const area = savedAddr.area || savedAddr.label || 'Saved Address';
    showToastAndReturn(`Delivering to ${area}`);
  };

  /**
   * Select a Searched Place suggestion
   * Opens map confirm screen to fine-tune doorstep pin!
   */
  const handleSelectSearchResult = async (place) => {
    placesSearchService.addRecentSearch(place);
    Keyboard.dismiss();

    // Fetch place details for coordinate accuracy
    const details = await placesSearchService.getPlaceDetails(place.placeId || place.id);
    const lat = details?.latitude ?? place.latitude;
    const lng = details?.longitude ?? place.longitude;
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng)) || lat === null || lng === null) {
      setToastMessage("Couldn't find the exact location for that place. Try another search or use your current location.");
      return;
    }

    router.push({
      pathname: '/location-pin',
      params: {
        lat,
        lng,
        name: place.name,
        area: place.area || place.name,
        secondary: place.secondary,
        fromSearch: 'true',
        ...(returnTo !== '/home' ? { returnTo } : {}),
      },
    });
  };

  const showToastAndReturn = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      if (returnTo !== '/home' && typeof router.dismissTo === 'function') {
        try {
          router.dismissTo(returnTo);
          return;
        } catch (_) {}
      }
      router.replace(returnTo);
    }, 400);
  };

  const renderLabelIcon = (label) => {
    const l = (label || '').toLowerCase();
    if (l.includes('home')) return 'home';
    if (l.includes('work') || l.includes('office')) return 'briefcase';
    if (l.includes('friend') || l.includes('family')) return 'users';
    return 'map-pin';
  };

  return (
    <ScreenContainer scrollable={false} safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          Select a location
        </AppText>
        <View style={{ width: 40 }} />
      </View>

      {/* Floating Feedback Toast */}
      {toastMessage && (
        <View style={styles.toastCard}>
          <AppIcon name="check" size={14} color="#FFFFFF" />
          <AppText variant="caption" weight="bold" color="#FFFFFF" style={{ marginLeft: 6 }}>
            {toastMessage}
          </AppText>
        </View>
      )}

      {/* Search Input Bar */}
      <View style={styles.searchBar}>
        <AppIcon name="search" size={18} color={colors.textSecondary} />
        <TextInput
          ref={searchInputRef}
          value={query}
          onChangeText={handleQueryChange}
          placeholder="Search for area, street name..."
          placeholderTextColor={colors.textPlaceholder}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="words"
        />
        {query.length > 0 && (
          <Pressable onPress={handleClearQuery} style={styles.clearBtn} hitSlop={8}>
            <AppIcon name="x" size={16} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* State A: User is typing a search query (>= 2 chars) */}
        {query.trim().length >= 2 ? (
          <View style={styles.searchResultsSection}>
            {isSearching ? (
              <View style={styles.searchingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <AppText variant="caption" color={colors.textSecondary} style={{ marginLeft: 8 }}>
                  Searching locations...
                </AppText>
              </View>
            ) : results.length > 0 ? (
              results.map((item, index) => (
                <Pressable
                  key={item.id || index}
                  onPress={() => handleSelectSearchResult(item)}
                  style={({ pressed }) => [
                    styles.resultRow,
                    pressed && styles.resultRowPressed,
                  ]}
                >
                  {/* Left Column: Pin Icon + Distance in km */}
                  <View style={styles.pinDistCol}>
                    <View style={styles.pinCircle}>
                      <AppIcon name="map-pin" size={14} color={colors.primary} />
                    </View>
                    {item.distanceKm != null ? (
                      <AppText variant="tiny" weight="bold" color={colors.textSecondary} style={styles.distText}>
                        {item.distanceKm} km
                      </AppText>
                    ) : null}
                  </View>

                  {/* Right Column: Bold Name + Grey Address */}
                  <View style={styles.resultDetails}>
                    <AppText variant="body" weight="bold" color={colors.textPrimary} numberOfLines={1}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
                      {item.secondary}
                    </AppText>
                  </View>
                </Pressable>
              ))
            ) : (
              <View style={styles.emptyResults}>
                <AppIcon name="map-pin" size={28} color={colors.border} />
                <AppText variant="body" weight="medium" color={colors.textSecondary} style={{ marginTop: 8 }}>
                  No results found for "{query}"
                </AppText>
                <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 2 }}>
                  Try a different area or landmark name
                </AppText>
              </View>
            )}
          </View>
        ) : (
          /* State B: Search box is empty -> Show "Use current location", Recent Searches, and Saved Addresses */
          <View>
            {/* Quick Action: "Use current location" */}
            <Pressable
              onPress={handleUseCurrentLocation}
              style={({ pressed }) => [
                styles.currentLocationRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.currentLocIconCircle}>
                {isAcquiringGps ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <AppIcon name="navigation" size={16} color={colors.primary} />
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText variant="body" weight="bold" color={colors.primary}>
                  Use current location
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Using GPS • High accuracy doorstep delivery
                </AppText>
              </View>
              <AppIcon name="chevron-right" size={18} color={colors.textSecondary} />
            </Pressable>

            {/* Recent Searches (last 5) */}
            {recentSearches.length > 0 && (
              <View style={styles.sectionWrap}>
                <View style={styles.sectionHeaderRow}>
                  <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.sectionTitle}>
                    RECENT SEARCHES
                  </AppText>
                  <Pressable
                    onPress={() => {
                      placesSearchService.clearRecentSearches();
                      setRecentSearches([]);
                    }}
                    hitSlop={8}
                  >
                    <AppText variant="tiny" weight="bold" color={colors.textSecondary}>
                      Clear
                    </AppText>
                  </Pressable>
                </View>

                {recentSearches.map((place, idx) => (
                  <Pressable
                    key={place.id || idx}
                    onPress={() => handleSelectSearchResult(place)}
                    style={({ pressed }) => [
                      styles.recentSearchRow,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <AppIcon name="clock" size={15} color={colors.textSecondary} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <AppText variant="bodySmall" weight="medium" color={colors.textPrimary} numberOfLines={1}>
                        {place.name}
                      </AppText>
                      <AppText variant="tiny" color={colors.textSecondary} numberOfLines={1}>
                        {place.secondary}
                      </AppText>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}

            {/* Saved Addresses Section */}
            <View style={styles.sectionWrap}>
              <View style={styles.sectionHeaderRow}>
                <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.sectionTitle}>
                  SAVED ADDRESSES
                </AppText>
                <Pressable onPress={() => router.push('/addresses')} hitSlop={8}>
                  <AppText variant="tiny" weight="bold" color={colors.primary}>
                    Manage
                  </AppText>
                </Pressable>
              </View>

              {savedAddresses && savedAddresses.length > 0 ? (
                savedAddresses.map((addr) => {
                  const isSelected = deliveryLocation?.addressId === addr.id;
                  const iconName = renderLabelIcon(addr.label);

                  return (
                    <Pressable
                      key={addr.id}
                      onPress={() => handleSelectSavedAddress(addr)}
                      style={({ pressed }) => [
                        styles.savedAddressCard,
                        isSelected && styles.savedAddressCardSelected,
                        pressed && styles.rowPressed,
                      ]}
                    >
                      <View style={styles.savedCardHeader}>
                        <View style={[styles.savedChipPill, isSelected && styles.savedChipPillSelected]}>
                          <AppIcon
                            name={iconName}
                            size={12}
                            color={isSelected ? '#FFFFFF' : colors.primary}
                          />
                          <AppText
                            variant="tiny"
                            weight="bold"
                            color={isSelected ? '#FFFFFF' : colors.primary}
                            style={{ marginLeft: 4 }}
                          >
                            {addr.label || 'Home'}
                          </AppText>
                        </View>

                        {addr.isDefault && (
                          <View style={styles.defaultTag}>
                            <AppText variant="tiny" weight="bold" color={colors.textSecondary}>
                              Default
                            </AppText>
                          </View>
                        )}
                      </View>

                      <AppText variant="body" weight="bold" color={colors.textPrimary} style={{ marginTop: 6 }}>
                        {addr.buildingName || addr.building || addr.area}
                      </AppText>

                      <AppText variant="caption" color={colors.textSecondary} numberOfLines={2} style={{ marginTop: 2 }}>
                        {addr.formattedAddress || [addr.houseNumber, addr.buildingName, addr.area, addr.city].filter(Boolean).join(', ')}
                      </AppText>

                      {addr.receiverName ? (
                        <View style={styles.receiverInfoRow}>
                          <AppIcon name="user" size={11} color={colors.textSecondary} />
                          <AppText variant="tiny" color={colors.textSecondary} style={{ marginLeft: 4 }}>
                            Receiver: {addr.receiverName} ({addr.receiverPhone || ''})
                          </AppText>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })
              ) : (
                <View style={styles.noSavedBox}>
                  <AppText variant="caption" color={colors.textSecondary}>
                    No saved addresses yet. Add your home or office address for 1-tap checkout.
                  </AppText>
                </View>
              )}

              {/* + Add Address Button */}
              <Pressable
                onPress={() => router.push('/address-edit')}
                style={({ pressed }) => [
                  styles.addAddressRow,
                  pressed && styles.rowPressed,
                ]}
              >
                <View style={styles.addPlusCircle}>
                  <AppIcon name="plus" size={14} color={colors.primary} />
                </View>
                <AppText variant="bodySmall" weight="bold" color={colors.primary} style={{ marginLeft: 10 }}>
                  Add Address
                </AppText>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  backBtn: {
    padding: spacing.xs,
  },
  toastCard: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: 8,
    ...shadows.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 48,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    ...fontStyle('callout', 400),
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  currentLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowPressed: {
    opacity: 0.7,
  },
  currentLocIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionWrap: {
    marginTop: spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    letterSpacing: 0.6,
  },
  recentSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  savedAddressCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radius.lg,
    padding: 12,
    marginTop: 8,
  },
  savedAddressCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FFF8FA',
  },
  savedCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savedChipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  savedChipPillSelected: {
    backgroundColor: colors.primary,
  },
  defaultTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  receiverInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  noSavedBox: {
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: radius.md,
    marginTop: 6,
  },
  addAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  addPlusCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchResultsSection: {
    marginTop: spacing.xs,
  },
  searchingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    justifyContent: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  resultRowPressed: {
    backgroundColor: '#F8FAFC',
  },
  pinDistCol: {
    alignItems: 'center',
    width: 44,
    marginRight: 10,
  },
  pinCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  distText: {
    marginTop: 3,
    ...fontMetrics('micro'),
  },
  resultDetails: {
    flex: 1,
    paddingTop: 2,
  },
  emptyResults: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
});
