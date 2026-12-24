/**
 * MACRA — 3-Step Account Deletion Screen
 * Calls the existing backend endpoint:
 *   POST /api/v1/users/me/account/deletion-request { reason }
 * which persists AccountDeletionRequest, deactivates the user, and revokes all sessions.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScreenContainer, AppIcon, AppText, PrimaryButton } from '../components';
import { colors, shadows, spacing } from '../theme';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import apiClient from '../services/api/apiClient';
import { fontMetrics, fontStyle } from '../theme/typography';

const REASON_PRESETS = [
  'No longer using Macra',
  'Delivery area not covered',
  'Privacy concerns',
  'Too many notifications',
  'Other',
];

const MAX_REASON_LENGTH = 500;

export default function DeleteAccountScreen() {
  const router = useRouter();
  const { customer, logout } = useCustomerStore();
  const clearCart = useCartStore((s) => s.clearCart);

  const [step, setStep] = useState(1);
  const [selectedPreset, setSelectedPreset] = useState('');
  const [reasonText, setReasonText] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmWord, setConfirmWord] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [doneData, setDoneData] = useState(null);

  const finalReason = [selectedPreset, reasonText.trim()].filter(Boolean).join(' — ').slice(0, MAX_REASON_LENGTH);
  const canSubmit = confirmWord.trim().toUpperCase() === 'DELETE' && !submitting;

  const handleBack = () => {
    if (doneData) {
      router.replace('/login');
      return;
    }
    if (step > 1) {
      setError('');
      setStep((s) => s - 1);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  const handleConfirmDelete = async () => {
    if (!canSubmit) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiClient.post('/users/me/account/deletion-request', {
        ...(finalReason ? { reason: finalReason } : {}),
      });
      setDoneData(res?.data || { status: 'REQUESTED' });
      try {
        clearCart();
      } catch (_) {}
      try {
        await logout();
      } catch (_) {}
      router.replace('/login');
    } catch (err) {
      setError(err?.message || 'Could not submit your deletion request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.root}
      header={
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={8} accessibilityLabel="Go back">
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <AppText variant="heading" weight="bold" color="#0F172A" style={styles.headerTitle}>
            Delete Account
          </AppText>
          <View style={styles.headerSpacer} />
        </View>
      }
    >
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {doneData ? (
            <View style={styles.card}>
              <View style={[styles.iconCircle, { backgroundColor: '#ECFDF5' }]}>
                <AppIcon name="check-circle" size={32} color="#15803D" />
              </View>
              <AppText variant="title" weight="bold" color="#0F172A" align="center">
                Deletion request submitted
              </AppText>
              <AppText variant="body" color="#475569" align="center" style={styles.bodyText}>
                Your account has been deactivated and all active sessions have been signed out.
              </AppText>
              {doneData.id ? (
                <View style={styles.refPill}>
                  <AppText variant="caption" weight="bold" color="#334155">
                    Request ID: #{doneData.id}
                  </AppText>
                </View>
              ) : null}
              <PrimaryButton
                title="Back to Login"
                onPress={() => router.replace('/login')}
                size="large"
                style={{ width: '100%', marginTop: 8 }}
              />
            </View>
          ) : (
            <>
              {/* Step Progress */}
              <View style={styles.progressRow}>
                {[1, 2, 3].map((n) => (
                  <View key={n} style={styles.progressItem}>
                    <View style={[styles.progressDot, step >= n && styles.progressDotActive]}>
                      <AppText variant="tiny" weight="bold" color={step >= n ? '#FFFFFF' : '#64748B'}>
                        {n}
                      </AppText>
                    </View>
                    {n < 3 ? <View style={[styles.progressLine, step > n && styles.progressLineActive]} /> : null}
                  </View>
                ))}
              </View>
              <AppText variant="caption" weight="semibold" color="#64748B" align="center" style={styles.stepLabel}>
                Step {step} of 3
              </AppText>

              {step === 1 && (
                <View style={styles.card}>
                  <AppText variant="title" weight="bold" color="#0F172A">
                    Tell us why you're leaving
                  </AppText>
                  <AppText variant="bodySmall" color="#64748B" style={styles.bodyText}>
                    Your feedback helps us improve MACRA. Selecting a reason is optional.
                  </AppText>

                  <View style={styles.chipsWrap}>
                    {REASON_PRESETS.map((preset) => {
                      const active = selectedPreset === preset;
                      return (
                        <Pressable
                          key={preset}
                          onPress={() => setSelectedPreset(active ? '' : preset)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <AppText
                            variant="caption"
                            weight="semibold"
                            color={active ? colors.primary : '#475569'}
                          >
                            {preset}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>

                  <AppText variant="caption" weight="semibold" color="#334155" style={styles.inputLabel}>
                    Reason (optional)
                  </AppText>
                  <TextInput
                    value={reasonText}
                    onChangeText={(t) => setReasonText(t.slice(0, MAX_REASON_LENGTH))}
                    placeholder="Tell us why you'd like to delete your account (optional)..."
                    placeholderTextColor="#94A3B8"
                    multiline
                    maxLength={MAX_REASON_LENGTH}
                    textAlignVertical="top"
                    style={styles.textArea}
                  />
                  <AppText variant="caption" color="#64748B" align="right" style={styles.counter}>
                    {reasonText.length}/{MAX_REASON_LENGTH}
                  </AppText>

                  <PrimaryButton
                    title="Continue"
                    onPress={() => setStep(2)}
                    size="large"
                    style={{ width: '100%' }}
                  />
                </View>
              )}

              {step === 2 && (
                <View style={styles.card}>
                  <View style={[styles.iconCircle, { backgroundColor: '#FEF2F2' }]}>
                    <AppIcon name="shield" size={28} color="#DC2626" />
                  </View>
                  <AppText variant="title" weight="bold" color="#0F172A" align="center">
                    Review before deleting
                  </AppText>
                  <AppText variant="bodySmall" color="#64748B" align="center" style={styles.bodyText}>
                    Account: {customer?.phone || customer?.name || 'Current Macra account'}
                  </AppText>

                  <View style={styles.infoList}>
                    <View style={styles.infoRow}>
                      <AppIcon name="check" size={16} color="#DC2626" />
                      <AppText variant="bodySmall" color="#334155" style={{ flex: 1, marginLeft: 10 }}>
                        Your account will be deactivated immediately.
                      </AppText>
                    </View>
                    <View style={styles.infoRow}>
                      <AppIcon name="check" size={16} color="#DC2626" />
                      <AppText variant="bodySmall" color="#334155" style={{ flex: 1, marginLeft: 10 }}>
                        All active sessions on your devices will be signed out.
                      </AppText>
                    </View>
                    <View style={styles.infoRow}>
                      <AppIcon name="check" size={16} color="#64748B" />
                      <AppText variant="bodySmall" color="#475569" style={{ flex: 1, marginLeft: 10 }}>
                        Past order invoices and payment records may be retained where legally required.
                      </AppText>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => setAcknowledged((v) => !v)}
                    style={styles.checkboxRow}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: acknowledged }}
                  >
                    <View style={[styles.checkboxBox, acknowledged && styles.checkboxBoxChecked]}>
                      {acknowledged ? <AppIcon name="check" size={13} color="#FFFFFF" /> : null}
                    </View>
                    <AppText variant="bodySmall" color="#0F172A" style={{ flex: 1, marginLeft: 10 }}>
                      I understand my account will be deactivated and I will be signed out.
                    </AppText>
                  </Pressable>

                  <PrimaryButton
                    title="Continue to Final Step"
                    onPress={() => setStep(3)}
                    disabled={!acknowledged}
                    size="large"
                    style={{ width: '100%' }}
                  />
                  <Pressable onPress={() => setStep(1)} style={styles.cancelLink}>
                    <AppText variant="bodySmall" weight="semibold" color="#64748B">
                      Go Back
                    </AppText>
                  </Pressable>
                </View>
              )}

              {step === 3 && (
                <View style={styles.card}>
                  <View style={[styles.iconCircle, { backgroundColor: '#FEF2F2' }]}>
                    <AppIcon name="trash-2" size={26} color="#DC2626" />
                  </View>
                  <AppText variant="title" weight="bold" color="#0F172A" align="center">
                    Final confirmation
                  </AppText>
                  <AppText variant="bodySmall" color="#64748B" align="center" style={styles.bodyText}>
                    Type <AppText variant="bodySmall" weight="bold" color="#DC2626">DELETE</AppText> below to confirm your account deletion request.
                  </AppText>

                  <TextInput
                    value={confirmWord}
                    onChangeText={(t) => {
                      setConfirmWord(t);
                      if (error) setError('');
                    }}
                    placeholder="Type DELETE"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    style={styles.confirmInput}
                  />

                  {error ? (
                    <View style={styles.errorBox}>
                      <AppText variant="caption" weight="semibold" color="#B91C1C">
                        {error}
                      </AppText>
                    </View>
                  ) : null}

                  <Pressable
                    onPress={handleConfirmDelete}
                    disabled={!canSubmit}
                    style={({ pressed }) => [
                      styles.deleteBtn,
                      !canSubmit && styles.deleteBtnDisabled,
                      pressed && canSubmit && { opacity: 0.9 },
                    ]}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <AppText variant="body" weight="bold" color="#FFFFFF">
                        Delete My Account
                      </AppText>
                    )}
                  </Pressable>

                  <Pressable onPress={() => router.replace('/profile')} style={styles.cancelLink}>
                    <AppText variant="bodySmall" weight="semibold" color={colors.primary}>
                      Keep My Account
                    </AppText>
                  </Pressable>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFBFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E1EA',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 38,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 36,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 6,
  },
  progressItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDotActive: {
    backgroundColor: colors.primary,
  },
  progressLine: {
    width: 44,
    height: 2,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 6,
  },
  progressLineActive: {
    backgroundColor: colors.primary,
  },
  stepLabel: {
    marginBottom: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F3E1EA',
    padding: 20,
    ...shadows.subtle,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  bodyText: {
    marginTop: 6,
    marginBottom: 16,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: '#FFF5F9',
  },
  inputLabel: {
    marginBottom: 6,
  },
  textArea: {
    minHeight: 100,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    padding: 12,
    ...fontMetrics('callout'),
    color: '#0F172A',
  },
  counter: {
    marginTop: 4,
    marginBottom: 16,
  },
  infoList: {
    backgroundColor: '#FFFBFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3E1EA',
    padding: 14,
    gap: 10,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.8,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    flexShrink: 0,
  },
  checkboxBoxChecked: {
    borderColor: '#DC2626',
    backgroundColor: '#DC2626',
  },
  confirmInput: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    ...fontStyle('bodyLarge', 700),
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 14,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 10,
    marginBottom: 12,
  },
  deleteBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnDisabled: {
    opacity: 0.45,
  },
  cancelLink: {
    alignSelf: 'center',
    paddingVertical: 12,
  },
  refPill: {
    backgroundColor: '#F8FAFC',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: 'center',
    marginVertical: 12,
  },
});
