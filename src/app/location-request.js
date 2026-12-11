/**
 * Macra Food — Request Macra Store (Screen 7)
 * Allows customers in unserviced areas to request Macra expansion to their neighbourhood.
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
import useCustomerStore from '../store/useCustomerStore';
import { useLocationStore } from '../store/useLocationStore';

const DIETARY_OPTIONS = [
  'High Protein Bowls',
  'Keto & Low Carb',
  'Balanced Plates',
  'Vegetarian & Vegan',
  'Clean Treats & Smoothies',
];

export default function RequestMacraStoreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { customer } = useCustomerStore();

  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);
  const [area, setArea] = useState(params.area || deliveryLocation?.area || '');
  const [pincode, setPincode] = useState(String(params.pincode || deliveryLocation?.pincode || ''));
  const [pincodeError, setPincodeError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [city, setCity] = useState(params.city || deliveryLocation?.city || '');
  const [stateName, setStateName] = useState(params.state || deliveryLocation?.state || '');
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [notes, setNotes] = useState('');
  const [selectedInterests, setSelectedInterests] = useState(['High Protein Bowls']);
  const [submitting, setSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState(null);

  const toggleInterest = (interest) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((item) => item !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleSubmit = async () => {
    if (!phone || phone.trim().length < 10) {
      setPhoneError('Please enter a valid 10-digit mobile number');
      return;
    }
    setPhoneError(null);
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPincodeError('Please enter your 6-digit pincode');
      return;
    }
    setPincodeError(null);
    setSubmitError(null);

    try {
      setSubmitting(true);
      const res = await locationRepository.submitStoreRequest({
        name,
        phone,
        email,
        area,
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        latitude: params.lat ? Number(params.lat) : deliveryLocation?.latitude ?? null,
        longitude: params.lng ? Number(params.lng) : deliveryLocation?.longitude ?? null,
        addressLine: deliveryLocation?.formattedAddress || null,
        notes,
        dietaryInterests: selectedInterests,
      });
      if (!res.success) {
        setSubmitError(res.message || 'Could not send your request. Please try again.');
        return;
      }

      if (res.success) {
        router.push({
          pathname: '/location-request-success',
          params: {
            area,
            city: city.trim(),
            phone,
          },
        });
      }
    } finally {
      setSubmitting(false);
    }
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
              Request Macra Store
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Bring clean, chef-crafted meals to your door
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footer}>
          {submitError ? (
            <AppText variant="caption" color={colors.error || '#DC2626'} style={{ marginBottom: 8 }}>
              {submitError}
            </AppText>
          ) : null}
          <PrimaryButton
            title="Submit Store Request"
            onPress={handleSubmit}
            loading={submitting}
            size="large"
          />
        </View>
      }
    >
      {/* Intro Box */}
      <View style={styles.introCard}>
        <AppText variant="title3" weight="bold" color={colors.primary} style={styles.introTitle}>
          Put {area} on Our Radar
        </AppText>
        <AppText variant="caption" color={colors.textPrimary} style={styles.introBody}>
          Macra expands based on neighbourhood demand. Submit your request and we'll alert you the
          moment a kitchen launches nearby!
        </AppText>
      </View>

      {/* Form Fields */}
      <View style={styles.formSection}>
        <AppInput
          label="Target Area / Locality *"
          value={area}
          onChangeText={setArea}
          placeholder="e.g. Shamshabad, Kompally, Uppal"
        />

        <AppInput
          label="City"
          value={city}
          onChangeText={setCity}
          placeholder="City"
        />

        <AppInput
          label="State"
          value={stateName}
          onChangeText={setStateName}
          placeholder="State"
        />

        <AppInput
          label="Pincode *"
          value={pincode}
          onChangeText={(text) => setPincode(text.replace(/\D/g, '').slice(0, 6))}
          placeholder="6-digit pincode"
          keyboardType="number-pad"
          maxLength={6}
          error={pincodeError}
        />

        <AppInput
          label="Your Mobile Number *"
          value={phone}
          onChangeText={(val) => {
            setPhone(val);
            if (phoneError) setPhoneError(null);
          }}
          placeholder="10-digit mobile number for launch alerts"
          keyboardType="phone-pad"
          maxLength={10}
          error={phoneError}
        />

        <AppInput
          label="Your Name (Optional)"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Arjun Reddy"
        />

        <AppInput
          label="Email Address (Optional)"
          value={email}
          onChangeText={setEmail}
          placeholder="e.g. arjun@example.com"
          keyboardType="email-address"
        />

        {/* Dietary Preferences of Interest */}
        <View style={styles.interestSection}>
          <AppText variant="caption" weight="bold" color={colors.textPrimary} style={styles.fieldLabel}>
            What meal styles would you order most?
          </AppText>
          <View style={styles.interestRow}>
            {DIETARY_OPTIONS.map((opt) => {
              const isSelected = selectedInterests.includes(opt);
              return (
                <Pressable
                  key={opt}
                  onPress={() => toggleInterest(opt)}
                  style={[
                    styles.interestPill,
                    isSelected && styles.interestPillSelected,
                  ]}
                >
                  <AppIcon
                    name={isSelected ? 'check' : 'plus'}
                    size={11}
                    color={isSelected ? colors.accent : colors.textSecondary}
                  />
                  <AppText
                    variant="caption"
                    weight={isSelected ? 'bold' : 'normal'}
                    color={isSelected ? colors.primary : colors.textSecondary}
                    style={{ marginLeft: 4 }}
                  >
                    {opt}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <AppInput
          label="Additional Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="e.g. Gated community with 1000+ residents"
          multiline
          numberOfLines={3}
        />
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
  introCard: {
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    padding: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  introTitle: {
    marginBottom: spacing.xs,
  },
  introBody: {
    lineHeight: 18,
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
  interestSection: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    marginBottom: spacing.xs + 2,
  },
  interestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  interestPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.background,
  },
  interestPillSelected: {
    backgroundColor: colors.sageGreenLight,
    borderColor: colors.forestGreen,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

