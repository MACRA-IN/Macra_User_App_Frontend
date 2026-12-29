/**
 * Macra Food — Edit Profile Screen (Redesigned)
 * Fields in exact order:
 *  1. Full Name (required)
 *  2. Email Address (Optional)
 *  3. Registered Mobile Number (read-only, neutral bg, lock icon)
 *  4. Date of Birth (Optional) — DD/MM/YYYY, cross-platform date picker, no future dates, clearable
 *  5. Gender (Optional) — clean bottom sheet with 5 options, clearable
 * - Primary Nutritional Goal / Nutrition Preference section removed from form (DB untouched)
 * - Dynamic initials + selectable nutrition profile badge
 * - Centered "Edit Profile" heading, Cancel top-left with unsaved-changes confirmation
 * - Full-width "Update Profile" button
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, AppIcon } from '../components';
import useCustomerStore from '../store/useCustomerStore';
import profileRepository from '../repositories/profileRepository';
import { fontMetrics } from '../theme/typography';

const PRIMARY_PINK = '#FF2B85';
const BG_SNOW = '#FFFBFC';
const PASTEL_PINK = '#FFCAE4';
const SOFT_PINK = '#FFF0F6';
const TEXT_DARK = '#1A0B14';
const TEXT_MUTED = '#6B5A63';
const BORDER_COLOR = '#E8DCE2';
const READONLY_BG = '#F3F1F2';

const AVATAR_OPTIONS = ['sparkles', 'award', 'zap', 'package', 'utensils', 'heart'];

const GENDER_OPTIONS = [
  { id: 'MALE', label: 'Male' },
  { id: 'FEMALE', label: 'Female' },
  { id: 'NON_BINARY', label: 'Non-binary' },
  { id: 'OTHER', label: 'Other' },
  { id: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function getInitials(name) {
  const clean = String(name || '').trim();
  if (!clean) return 'M';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isoToDisplayDob(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function genderLabel(id) {
  return GENDER_OPTIONS.find((g) => g.id === id)?.label || '';
}

function daysInMonth(year, monthIdx) {
  return new Date(year, monthIdx + 1, 0).getDate();
}

export default function ProfileEditScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { customer, setCustomer, updateProfile } = useCustomerStore();

  const initialName = customer?.name || '';
  const initialEmail = customer?.email || '';
  const initialDob = customer?.dateOfBirth || '';
  const initialGender = customer?.gender || '';
  const initialBadge = customer?.avatarBadge || customer?.avatarUri || 'sparkles';

  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [dob, setDob] = useState(initialDob);
  const [gender, setGender] = useState(initialGender);
  const [selectedBadge, setSelectedBadge] = useState(initialBadge);

  const [showGenderSheet, setShowGenderSheet] = useState(false);
  const [showDobModal, setShowDobModal] = useState(false);

  // Picker cursor state
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const todayIso = useMemo(() => now.toISOString().slice(0, 10), [now]);
  const years = useMemo(() => {
    const arr = [];
    for (let y = currentYear; y >= currentYear - 110; y--) arr.push(y);
    return arr;
  }, [currentYear]);

  const [pickYear, setPickYear] = useState(() => (initialDob ? Number(initialDob.slice(0, 4)) : 2000));
  const [pickMonth, setPickMonth] = useState(() => (initialDob ? Number(initialDob.slice(5, 7)) - 1 : 0));
  const [pickDay, setPickDay] = useState(() => (initialDob ? Number(initialDob.slice(8, 10)) : 1));

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hydrate latest profile from server on open (ensures DOB & gender load cleanly)
  useEffect(() => {
    let alive = true;
    profileRepository
      .getProfile()
      .then((fresh) => {
        if (!alive || !fresh) return;
        setCustomer({ ...customer, ...fresh }, undefined, undefined);
        setName(fresh.name || '');
        setEmail(fresh.email || '');
        setDob(fresh.dateOfBirth || '');
        setGender(fresh.gender || '');
        if (fresh.avatarBadge) setSelectedBadge(fresh.avatarBadge);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const hasUnsavedChanges =
    name.trim() !== initialName.trim() ||
    email.trim() !== initialEmail.trim() ||
    dob !== initialDob ||
    gender !== initialGender ||
    selectedBadge !== initialBadge;

  const handleCancel = () => {
    if (!hasUnsavedChanges) {
      if (router.canGoBack()) router.back();
      else router.replace('/profile');
      return;
    }
    Alert.alert('Discard changes?', 'You have unsaved changes to your profile.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => (router.canGoBack() ? router.back() : router.replace('/profile')) },
    ]);
  };

  const openDobPicker = () => {
    if (dob && /^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      setPickYear(Number(dob.slice(0, 4)));
      setPickMonth(Number(dob.slice(5, 7)) - 1);
      setPickDay(Number(dob.slice(8, 10)));
    }
    setShowDobModal(true);
  };

  const confirmDob = () => {
    const maxDay = daysInMonth(pickYear, pickMonth);
    const safeDay = Math.min(pickDay, maxDay);
    const iso = `${pickYear}-${String(pickMonth + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
    if (iso > todayIso) {
      Alert.alert('Invalid Date', 'Date of birth cannot be in the future.');
      return;
    }
    setDob(iso);
    setShowDobModal(false);
    setErrorMsg('');
  };

  const isEmailValid = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isFormValid = name.trim().length >= 2 && isEmailValid;

  const handleUpdate = async () => {
    if (isSubmitting) return;
    setErrorMsg('');

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (dob && dob > todayIso) {
      setErrorMsg('Date of birth cannot be in the future.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await profileRepository.updateProfile({
        name: trimmedName,
        email: trimmedEmail,
        dateOfBirth: dob || null,
        gender: gender || null,
        avatarBadge: selectedBadge,
      });

      if (!result.success) {
        setErrorMsg(result.error || 'Failed to update profile.');
        return;
      }

      const freshProfile = result.profile || {};
      updateProfile({
        name: freshProfile.name ?? trimmedName,
        email: freshProfile.email ?? trimmedEmail,
        dateOfBirth: freshProfile.dateOfBirth ?? (dob || null),
        gender: freshProfile.gender ?? (gender || null),
        avatarBadge: freshProfile.avatarBadge ?? selectedBadge,
        avatarUri: freshProfile.avatarBadge ?? selectedBadge,
      });

      Alert.alert('Success', 'Profile updated successfully', [
        { text: 'OK', onPress: () => (router.canGoBack() ? router.back() : router.replace('/profile')) },
      ]);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const maxDayForPicker = daysInMonth(pickYear, pickMonth);
  const days = useMemo(() => {
    const arr = [];
    for (let d = 1; d <= maxDayForPicker; d++) arr.push(d);
    return arr;
  }, [maxDayForPicker]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Perfectly centered header with Cancel on top-left */}
      <View style={styles.header}>
        <Pressable onPress={handleCancel} style={styles.cancelBtn} hitSlop={10}>
          <AppText variant="body" weight="semibold" color={PRIMARY_PINK}>
            Cancel
          </AppText>
        </Pressable>
        <View style={styles.headerTitleOverlay} pointerEvents="none">
          <AppText variant="h3" weight="bold" color={TEXT_DARK} align="center">
            Edit Profile
          </AppText>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar Initials + Badge Selection */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarCircle}>
              <AppText variant="h1" weight="bold" color="#FFFFFF">
                {getInitials(name || customer?.name)}
              </AppText>
              <View style={styles.selectedBadgePill}>
                <AppIcon name={selectedBadge} size={13} color={PRIMARY_PINK} />
              </View>
            </View>
            <AppText variant="caption" color={TEXT_MUTED} style={{ marginTop: 10 }}>
              Choose your profile badge
            </AppText>
            <View style={styles.badgeRow}>
              {AVATAR_OPTIONS.map((item) => {
                const active = selectedBadge === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setSelectedBadge(item)}
                    style={[styles.badgeOption, active && styles.badgeOptionActive]}
                    accessibilityLabel={`Select ${item} badge`}
                  >
                    <AppIcon name={item} size={18} color={active ? PRIMARY_PINK : TEXT_MUTED} />
                  </Pressable>
                );
              })}
            </View>
          </View>

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <AppIcon name="alert" size={15} color="#DC2626" />
              <AppText variant="caption" weight="semibold" color="#DC2626" style={{ marginLeft: 6, flex: 1 }}>
                {errorMsg}
              </AppText>
            </View>
          ) : null}

          {/* Form Fields in Exact Requested Order */}
          <View style={styles.formCard}>
            {/* 1. Full Name */}
            <AppText variant="caption" weight="bold" color={TEXT_DARK} style={styles.label}>
              Full Name <AppText variant="caption" weight="bold" color={PRIMARY_PINK}>*</AppText>
            </AppText>
            <TextInput
              value={name}
              onChangeText={(txt) => {
                setName(txt);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Enter your full name"
              placeholderTextColor="#9A8C93"
              style={styles.input}
              autoCapitalize="words"
            />

            {/* 2. Email Address (Optional) */}
            <AppText variant="caption" weight="bold" color={TEXT_DARK} style={[styles.label, styles.fieldGap]}>
              Email Address (Optional)
            </AppText>
            <View style={styles.inputWrap}>
              <TextInput
                value={email}
                onChangeText={(txt) => {
                  setEmail(txt);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="you@example.com"
                placeholderTextColor="#9A8C93"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.inputInner}
              />
              {email ? (
                <Pressable onPress={() => setEmail('')} hitSlop={8}>
                  <AppIcon name="x" size={16} color={TEXT_MUTED} />
                </Pressable>
              ) : null}
            </View>

            {/* 3. Registered Mobile Number (Read-only) */}
            <AppText variant="caption" weight="bold" color={TEXT_DARK} style={[styles.label, styles.fieldGap]}>
              Registered Mobile Number
            </AppText>
            <View style={styles.readOnlyBox}>
              <AppText variant="body" weight="semibold" color={TEXT_MUTED} style={{ flex: 1 }}>
                {customer?.phone || '—'}
              </AppText>
              <AppIcon name="lock" size={16} color={TEXT_MUTED} />
            </View>
            <AppText variant="tiny" color={TEXT_MUTED} style={{ marginTop: 4 }}>
              Your mobile number is linked to your account.
            </AppText>

            {/* 4. Date of Birth (Optional) */}
            <AppText variant="caption" weight="bold" color={TEXT_DARK} style={[styles.label, styles.fieldGap]}>
              Date of Birth (Optional)
            </AppText>
            <Pressable onPress={openDobPicker} style={styles.selectBox}>
              <AppIcon name="calendar" size={17} color={dob ? PRIMARY_PINK : TEXT_MUTED} />
              <AppText
                variant="body"
                color={dob ? TEXT_DARK : '#9A8C93'}
                weight={dob ? 'semibold' : 'regular'}
                style={{ flex: 1, marginLeft: 10 }}
              >
                {dob ? isoToDisplayDob(dob) : 'DD/MM/YYYY'}
              </AppText>
              {dob ? (
                <Pressable onPress={() => setDob('')} hitSlop={8}>
                  <AppIcon name="x" size={16} color={TEXT_MUTED} />
                </Pressable>
              ) : (
                <AppIcon name="chevron-down" size={17} color={TEXT_MUTED} />
              )}
            </Pressable>

            {/* 5. Gender (Optional) */}
            <AppText variant="caption" weight="bold" color={TEXT_DARK} style={[styles.label, styles.fieldGap]}>
              Gender (Optional)
            </AppText>
            <Pressable onPress={() => setShowGenderSheet(true)} style={styles.selectBox}>
              <AppText
                variant="body"
                color={gender ? TEXT_DARK : '#9A8C93'}
                weight={gender ? 'semibold' : 'regular'}
                style={{ flex: 1 }}
              >
                {gender ? genderLabel(gender) : 'Select gender'}
              </AppText>
              {gender ? (
                <Pressable onPress={() => setGender('')} hitSlop={8}>
                  <AppIcon name="x" size={16} color={TEXT_MUTED} />
                </Pressable>
              ) : (
                <AppIcon name="chevron-down" size={17} color={TEXT_MUTED} />
              )}
            </Pressable>
          </View>

          {/* Full-width Update Profile Button (NO separate Cancel button at bottom) */}
          <Pressable
            onPress={handleUpdate}
            disabled={!isFormValid || isSubmitting}
            style={[styles.updateBtn, (!isFormValid || isSubmitting) && styles.updateBtnDisabled]}
            accessibilityRole="button"
            accessibilityLabel="Update Profile"
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <AppText variant="body" weight="bold" color="#FFFFFF">
                Update Profile
              </AppText>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Gender Selection Bottom Sheet */}
      <Modal visible={showGenderSheet} transparent animationType="fade" onRequestClose={() => setShowGenderSheet(false)}>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowGenderSheet(false)} />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 14, 24) }]}>
            <View style={styles.dragHandle} />
            <View style={styles.sheetHeader}>
              <AppText variant="h3" weight="bold" color={TEXT_DARK}>Select gender</AppText>
              <Pressable onPress={() => setShowGenderSheet(false)} style={styles.sheetClose}>
                <AppIcon name="x" size={18} color={TEXT_MUTED} />
              </Pressable>
            </View>
            <View style={{ gap: 8, marginTop: 12 }}>
              {GENDER_OPTIONS.map((opt) => {
                const active = gender === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      setGender(opt.id);
                      setShowGenderSheet(false);
                    }}
                    style={[styles.sheetOption, active && styles.sheetOptionActive]}
                  >
                    <AppText variant="body" weight={active ? 'bold' : 'semibold'} color={TEXT_DARK} style={{ flex: 1 }}>
                      {opt.label}
                    </AppText>
                    <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
                      {active ? <View style={styles.radioInner} /> : null}
                    </View>
                  </Pressable>
                );
              })}
              {gender ? (
                <Pressable
                  onPress={() => {
                    setGender('');
                    setShowGenderSheet(false);
                  }}
                  style={styles.clearOptionBtn}
                >
                  <AppText variant="caption" weight="bold" color={TEXT_MUTED}>
                    Clear selection
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>

      {/* Date of Birth Picker Modal (Cross-platform Day / Month / Year) */}
      <Modal visible={showDobModal} transparent animationType="fade" onRequestClose={() => setShowDobModal(false)}>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowDobModal(false)} />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 14, 24) }]}>
            <View style={styles.dragHandle} />
            <View style={styles.sheetHeader}>
              <AppText variant="h3" weight="bold" color={TEXT_DARK}>Date of Birth</AppText>
              <Pressable onPress={() => setShowDobModal(false)} style={styles.sheetClose}>
                <AppIcon name="x" size={18} color={TEXT_MUTED} />
              </Pressable>
            </View>
            <View style={styles.dobColumns}>
              {/* Day */}
              <View style={{ flex: 0.8 }}>
                <AppText variant="tiny" weight="bold" color={TEXT_MUTED} align="center" style={{ marginBottom: 6 }}>
                  DAY
                </AppText>
                <ScrollView style={styles.dobScroll} showsVerticalScrollIndicator={false}>
                  {days.map((d) => {
                    const active = pickDay === d;
                    return (
                      <Pressable
                        key={d}
                        onPress={() => setPickDay(d)}
                        style={[styles.dobItem, active && styles.dobItemActive]}
                      >
                        <AppText variant="body" weight={active ? 'bold' : 'regular'} color={active ? PRIMARY_PINK : TEXT_DARK}>
                          {String(d).padStart(2, '0')}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              {/* Month */}
              <View style={{ flex: 1 }}>
                <AppText variant="tiny" weight="bold" color={TEXT_MUTED} align="center" style={{ marginBottom: 6 }}>
                  MONTH
                </AppText>
                <ScrollView style={styles.dobScroll} showsVerticalScrollIndicator={false}>
                  {MONTHS.map((m, idx) => {
                    const active = pickMonth === idx;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setPickMonth(idx)}
                        style={[styles.dobItem, active && styles.dobItemActive]}
                      >
                        <AppText variant="body" weight={active ? 'bold' : 'regular'} color={active ? PRIMARY_PINK : TEXT_DARK}>
                          {m}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              {/* Year */}
              <View style={{ flex: 1.1 }}>
                <AppText variant="tiny" weight="bold" color={TEXT_MUTED} align="center" style={{ marginBottom: 6 }}>
                  YEAR
                </AppText>
                <ScrollView style={styles.dobScroll} showsVerticalScrollIndicator={false}>
                  {years.map((y) => {
                    const active = pickYear === y;
                    return (
                      <Pressable
                        key={y}
                        onPress={() => setPickYear(y)}
                        style={[styles.dobItem, active && styles.dobItemActive]}
                      >
                        <AppText variant="body" weight={active ? 'bold' : 'regular'} color={active ? PRIMARY_PINK : TEXT_DARK}>
                          {y}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
            <Pressable onPress={confirmDob} style={[styles.updateBtn, { marginTop: 14 }]}>
              <AppText variant="body" weight="bold" color="#FFFFFF">
                Confirm Date
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG_SNOW },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 52,
  },
  cancelBtn: { minWidth: 60, paddingVertical: 8 },
  headerTitleOverlay: { position: 'absolute', left: 72, right: 72, alignItems: 'center' },
  headerSpacer: { width: 60 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 10 },
  avatarSection: { alignItems: 'center', marginBottom: 20 },
  avatarCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: PRIMARY_PINK,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  selectedBadgePill: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: PASTEL_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  badgeOption: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeOptionActive: {
    borderColor: PRIMARY_PINK,
    backgroundColor: SOFT_PINK,
    borderWidth: 1.5,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  label: { marginBottom: 6 },
  fieldGap: { marginTop: 16 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    ...fontMetrics('body'),
    color: TEXT_DARK,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  inputInner: { ...fontMetrics('body'), flex: 1, color: TEXT_DARK },
  readOnlyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: READONLY_BG,
    borderWidth: 1,
    borderColor: '#E0DCE0',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  updateBtn: {
    backgroundColor: PRIMARY_PINK,
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  updateBtnDisabled: { backgroundColor: '#F4A6C8' },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 11, 20, 0.42)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DDD0D6',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8F2F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  sheetOptionActive: {
    borderColor: PRIMARY_PINK,
    backgroundColor: SOFT_PINK,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBBDC4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: { borderColor: PRIMARY_PINK },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: PRIMARY_PINK },
  clearOptionBtn: { alignItems: 'center', paddingVertical: 10 },
  dobColumns: { flexDirection: 'row', gap: 8, marginTop: 12 },
  dobScroll: { maxHeight: 190, borderWidth: 1, borderColor: BORDER_COLOR, borderRadius: 12 },
  dobItem: { paddingVertical: 10, alignItems: 'center' },
  dobItemActive: { backgroundColor: SOFT_PINK },
});
