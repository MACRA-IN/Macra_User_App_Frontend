/**
 * Support Ticket Screen
 * Support ticket submission form, category selection, validation, and confirmation state.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, TextInput, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppInput, PrimaryButton, SecondaryButton, AppIcon } from '../components';
import supportRepository from '../repositories/supportRepository';

const TICKET_CATEGORIES = [
  'Order Delay / Issue',
  'Payment & Billing Query',
  'Food Quality & Packaging',
  'Delivery Experience',
  'General Inquiry',
];

export default function SupportTicketScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [category, setCategory] = useState(TICKET_CATEGORIES[0]);
  const [orderId, setOrderId] = useState(params.orderId || '');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const handleSubmit = async () => {
    setErrorMsg('');

    if (!subject.trim() || subject.trim().length < 5) {
      setErrorMsg('Subject must be at least 5 characters.');
      return;
    }

    if (!description.trim() || description.trim().length < 15) {
      setErrorMsg('Please describe your issue in more detail (at least 15 characters).');
      return;
    }

    setIsSubmitting(true);
    const result = await supportRepository.submitTicket({
      category,
      orderId: orderId.trim(),
      subject: subject.trim(),
      description: description.trim(),
    });
    setIsSubmitting(false);

    if (result.success) {
      setSubmittedTicket(result.ticket);
    } else {
      setErrorMsg(result.error || 'Failed to submit support ticket.');
    }
  };

  // Confirmation View after successful submission
  if (submittedTicket) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.successContainer}>
        <View style={styles.successCard}>
          <View style={styles.successIconCircle}>
            <AppIcon name="ticket" size={32} color={colors.forestGreen} />
          </View>

          <AppText variant="h2" weight="bold" color={colors.forestGreen} style={styles.successTitle}>
            Ticket Raised Successfully
          </AppText>

          <View style={styles.ticketIdPill}>
            <AppText variant="body" weight="heavy" color={colors.forestGreen}>
              Ticket ID: {submittedTicket.id}
            </AppText>
          </View>

          <AppText variant="body" color={colors.textSecondary} align="center" style={styles.successDesc}>
            We have received your request regarding{' '}
            <AppText variant="body" weight="bold" color={colors.textPrimary}>
              "{submittedTicket.subject}"
            </AppText>
            . Our Hyderabad Macra Care team has been notified.
          </AppText>

          <View style={styles.slaBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppIcon name="clock" size={14} color={colors.textPrimary} />
              <AppText variant="caption" weight="bold" color={colors.textPrimary}>
                Expected Resolution Window:
              </AppText>
            </View>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              {submittedTicket.estimatedResponseTime} (11:00 AM – 11:00 PM IST)
            </AppText>
          </View>

          <View style={styles.demoNotice}>
            <AppText variant="caption" color={colors.textMuted} align="center">
              Notice: This is a demonstration support portal. In production, this ticket connects authoritatively with Macra Customer CRM & live chat.
            </AppText>
          </View>

          <PrimaryButton
            title="Done"
            onPress={() => router.back()}
            style={styles.doneBtn}
          />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          Raise Support Ticket
        </AppText>
        <View style={{ width: 50 }} />
      </View>

      <AppText variant="body" color={colors.textSecondary} style={styles.introText}>
        Let us know what went wrong or how we can assist you with your orders and meals.
      </AppText>

      {/* Error Banner */}
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={16} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 6 }}>
            {errorMsg}
          </AppText>
        </View>
      ) : null}

      {/* Form Card */}
      <View style={styles.formCard}>
        {/* Category Picker */}
        <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.sectionLabel}>
          SELECT ISSUE CATEGORY *
        </AppText>
        <View style={styles.categoryWrap}>
          {TICKET_CATEGORIES.map((cat) => {
            const isSelected = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.categoryChip, isSelected && styles.categoryChipSelected]}
              >
                <AppText
                  variant="caption"
                  weight={isSelected ? 'bold' : 'medium'}
                  color={isSelected ? colors.warmIvory : colors.textPrimary}
                >
                  {cat}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {/* Optional Order ID */}
        <AppInput
          label="Order ID (Optional)"
          value={orderId}
          onChangeText={setOrderId}
          placeholder="e.g. ORD_MACRA_8921"
          containerStyle={styles.inputSpacing}
        />

        {/* Subject */}
        <AppInput
          label="Subject / Summary *"
          value={subject}
          onChangeText={(txt) => {
            setSubject(txt);
            setErrorMsg('');
          }}
          placeholder="Brief description of the query"
          containerStyle={styles.inputSpacing}
        />

        {/* Description Textarea */}
        <View style={styles.textareaContainer}>
          <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.textareaLabel}>
            DETAILED DESCRIPTION *
          </AppText>
          <TextInput
            placeholder="Please share specific details, timestamps, or ingredients involved..."
            placeholderTextColor={colors.textPlaceholder}
            multiline
            numberOfLines={4}
            value={description}
            onChangeText={(txt) => {
              setDescription(txt);
              setErrorMsg('');
            }}
            style={styles.textareaInput}
            textAlignVertical="top"
          />
          <AppText variant="caption" color={colors.textMuted} style={styles.charCount}>
            {description.length} characters (min 15)
          </AppText>
        </View>
      </View>

      {/* Submit Button */}
      <View style={styles.actionsContainer}>
        <PrimaryButton
          title={isSubmitting ? 'Submitting Ticket...' : 'Submit Support Ticket'}
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={styles.submitBtn}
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
    marginBottom: spacing.xs,
  },
  backBtn: {
    paddingVertical: spacing.xs,
  },
  introText: {
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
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
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  categoryChip: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  categoryChipSelected: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  inputSpacing: {
    marginBottom: spacing.md,
  },
  textareaContainer: {
    marginBottom: spacing.xs,
  },
  textareaLabel: {
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  textareaInput: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    padding: spacing.md,
    height: 110,
    fontSize: 14,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  charCount: {
    marginTop: spacing.xxs,
    textAlign: 'right',
  },
  actionsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  submitBtn: {
    width: '100%',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenPadding,
  },
  successCard: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: radius.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.forestGreenSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  successTitle: {
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  ticketIdPill: {
    backgroundColor: colors.forestGreenSurface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginBottom: spacing.md,
  },
  successDesc: {
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  slaBox: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
    width: '100%',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  demoNotice: {
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.sm,
  },
  doneBtn: {
    width: '100%',
  },
});

