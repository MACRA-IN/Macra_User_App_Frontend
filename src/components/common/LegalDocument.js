/**
 * Shared layout for the legal screens (Privacy Policy, Terms of Use).
 * Content is passed as data: { heading, paragraphs?, bullets?: [{ label?, text }] }.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../../theme';
import AppText from './AppText';
import AppIcon from './AppIcon';
import ScreenContainer from './ScreenContainer';

export default function LegalDocument({ title, effectiveLine, intro, sections = [], contact }) {
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backBtn} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back">
          <AppIcon name="arrow-left" size={18} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary} accessibilityRole="header">
          {title}
        </AppText>
        <View style={styles.headerSpacer} />
      </View>

      {effectiveLine ? (
        <AppText variant="caption" color={colors.textMuted} style={styles.effectiveDate}>
          {effectiveLine}
        </AppText>
      ) : null}

      <View style={styles.contentCard}>
        {intro ? (
          <AppText variant="body" color={colors.textSecondary} style={styles.intro}>
            {intro}
          </AppText>
        ) : null}

        {sections.map((section, index) => (
          <View key={section.heading}>
            {index > 0 || intro ? <View style={styles.divider} /> : null}
            <View style={styles.section}>
              <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
                {`${index + 1}. ${section.heading}`}
              </AppText>
              {(section.paragraphs || []).map((text) => (
                <AppText key={text.slice(0, 40)} variant="body" color={colors.textSecondary} style={styles.paragraph}>
                  {text}
                </AppText>
              ))}
              {section.bullets?.length ? (
                <View style={styles.bulletList}>
                  {section.bullets.map((bullet) => (
                    <AppText key={(bullet.label || '') + bullet.text.slice(0, 30)} variant="body" color={colors.textSecondary}>
                      {'• '}
                      {bullet.label ? (
                        <AppText weight="bold" color={colors.textPrimary}>
                          {`${bullet.label}: `}
                        </AppText>
                      ) : null}
                      {bullet.text}
                    </AppText>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ))}

        {contact ? (
          <View style={styles.contactCard}>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              {contact.title}
            </AppText>
            {contact.lines.map((line) => (
              <AppText key={line} variant="caption" color={colors.textSecondary} style={styles.contactLine}>
                {line}
              </AppText>
            ))}
          </View>
        ) : null}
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
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  effectiveDate: {
    marginBottom: spacing.lg,
  },
  contentCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xxl,
  },
  intro: {
    paddingVertical: spacing.xs,
  },
  section: {
    paddingVertical: spacing.xs,
  },
  sectionHeading: {
    marginBottom: spacing.xs,
  },
  paragraph: {
    marginBottom: spacing.xs,
  },
  bulletList: {
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.lg,
  },
  contactCard: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.lg,
  },
  contactLine: {
    marginTop: 2,
  },
});
