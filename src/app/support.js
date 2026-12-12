/**
 * Help & Support Screen
 * Figma reference: 96:2995
 * FAQ directory, category filtering, search, and support ticket creation entry point.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, PrimaryButton, SecondaryButton, AppIcon } from '../components';
import supportRepository from '../repositories/supportRepository';

const CATEGORIES = [
  { id: 'ALL', label: 'All FAQs' },
  { id: 'ORDERS', label: 'Orders' },
  { id: 'PAYMENTS', label: 'Payments' },
  { id: 'DELIVERY', label: 'Delivery' },
  { id: 'NUTRITION', label: 'Nutrition' },
];

export default function SupportScreen() {
  const router = useRouter();

  const [activeCategory, setActiveCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [faqs, setFaqs] = useState([]);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    supportRepository.getFaqs(activeCategory).then(setFaqs);
  }, [activeCategory]);

  const filteredFaqs = faqs.filter((f) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
  });

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          Help & Support
        </AppText>
        <View style={{ width: 50 }} />
      </View>

      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <AppText variant="h2" weight="bold" color={colors.forestGreen} style={styles.heroTitle}>
          How can we assist you today?
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSub}>
          Find answers regarding kitchen assignment, contactless deliveries, nutritional metrics, and payments.
        </AppText>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <AppIcon name="search" size={16} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            placeholder="Search FAQs, e.g. 'refund', 'kitchen'..."
            placeholderTextColor={colors.textPlaceholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <AppIcon name="close" size={14} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Category Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        {CATEGORIES.map((c) => {
          const isSelected = activeCategory === c.id;
          return (
            <Pressable
              key={c.id}
              onPress={() => setActiveCategory(c.id)}
              style={[styles.categoryChip, isSelected && styles.categoryChipSelected]}
            >
              <AppText
                variant="caption"
                weight={isSelected ? 'bold' : 'medium'}
                color={isSelected ? colors.warmIvory : colors.textPrimary}
              >
                {c.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* FAQ Accordion List */}
      <View style={styles.faqSection}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.sectionLabel}>
          {faqs.length ? `FREQUENTLY ASKED QUESTIONS (${filteredFaqs.length})` : 'FREQUENTLY ASKED QUESTIONS'}
        </AppText>

        {filteredFaqs.length === 0 ? (
          <View style={styles.noResultsCard}>
            <AppText variant="body" color={colors.textSecondary} align="center">
              {faqs.length === 0
                ? 'Answers to common questions will appear here soon. For help right now, raise a support ticket below.'
                : searchQuery.trim()
                ? `No questions match "${searchQuery.trim()}".`
                : 'No questions in this category yet.'}
            </AppText>
          </View>
        ) : (
          <View style={styles.faqList}>
            {filteredFaqs.map((item) => {
              const isExpanded = expandedId === item.id;
              return (
                <View key={item.id} style={styles.faqCard}>
                  <Pressable
                    onPress={() => toggleExpand(item.id)}
                    style={styles.faqHeader}
                  >
                    <AppText
                      variant="body"
                      weight="semibold"
                      color={isExpanded ? colors.forestGreen : colors.textPrimary}
                      style={styles.questionText}
                    >
                      {item.question}
                    </AppText>
                    <AppText variant="body" weight="bold" color={colors.textMuted}>
                      {isExpanded ? '−' : '+'}
                    </AppText>
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.faqBody}>
                      <AppText variant="body" color={colors.textSecondary} style={styles.answerText}>
                        {item.answer}
                      </AppText>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Direct Support Card */}
      <View style={styles.supportCard}>
        <View style={styles.supportBadge}>
          <AppIcon name="help-circle" size={24} color={colors.forestGreen} />
        </View>
        <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.supportTitle}>
          Still have questions?
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center" style={styles.supportSub}>
          Our Macra Care team in Hyderabad is ready to assist with any active orders, ingredient questions, or account needs.
        </AppText>

        <PrimaryButton
          title="Raise a Support Ticket"
          onPress={() => router.push('/support-ticket')}
          style={styles.ticketBtn}
        />

        <View style={styles.emailRow}>
          <AppText variant="caption" color={colors.textMuted}>
            Email us directly at:
          </AppText>
          <AppText variant="caption" weight="bold" color={colors.forestGreen}>
            {' '}support@macrafood.in
          </AppText>
        </View>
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
    marginBottom: spacing.md,
  },
  backBtn: {
    paddingVertical: spacing.xs,
  },
  heroCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.md,
  },
  heroTitle: {
    marginBottom: spacing.xs,
  },
  heroSub: {
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: 14,
    color: colors.textPrimary,
  },
  categoryScroll: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  categoryChipSelected: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  faqSection: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  noResultsCard: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  faqList: {
    gap: spacing.sm,
  },
  faqCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  questionText: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  faqBody: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  answerText: {
    lineHeight: 20,
  },
  supportCard: {
    backgroundColor: colors.forestGreenSurface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.sageGreenLight,
  },
  supportBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  supportTitle: {
    marginBottom: spacing.xs,
  },
  supportSub: {
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  ticketBtn: {
    width: '100%',
    marginBottom: spacing.md,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

