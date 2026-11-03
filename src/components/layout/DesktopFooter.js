/**
 * DesktopFooter Component
 * Professional desktop and laptop footer presenting Macra Food's brand,
 * quick navigation, proprietary kitchen hub directory in Hyderabad, and trust badges.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import AppLogo from '../common/AppLogo';
import AppText from '../common/AppText';
import AppIcon from '../common/AppIcon';

export default function DesktopFooter({ maxWidth = 1280 }) {
  const router = useRouter();

  const exploreLinks = [
    { label: 'Nutrition Menu', route: '/catalogue' },
    { label: 'Saved Favourites', route: '/favourites' },
    { label: 'Order History', route: '/orders' },
    { label: 'Customer Support', route: '/support' },
  ];

  const policyLinks = [
    { label: 'Privacy Policy', route: '/privacy' },
    { label: 'Terms of Service', route: '/terms' },
    { label: 'Refund Policy', route: '/support' },
    { label: 'Food Safety Standards', route: '/support' },
  ];

  const hyderabadHubs = [
    { name: 'Madhapur Flagship Hub', code: 'HYD-01', area: 'HITEC City Phase 2' },
    { name: 'Gachibowli Central Kitchen', code: 'HYD-02', area: 'Financial District' },
    { name: 'Kondapur Culinary Hub', code: 'HYD-03', area: 'Botanical Garden Rd' },
    { name: 'Jubilee Hills Station', code: 'HYD-04', area: 'Road No. 36' },
  ];

  return (
    <View style={styles.footerRoot}>
      <View style={[styles.innerContainer, { maxWidth }]}>
        {/* Top Section: Brand & Link Columns */}
        <View style={styles.topColumns}>
          {/* Column 1: Brand Info */}
          <View style={styles.brandCol}>
            <AppLogo size="medium" variant="light" showTagline={true} />
            <AppText variant="bodySmall" color={colors.textMuted} style={styles.brandBio}>
              Proprietary cloud kitchen network dedicated to clean culinary craftsmanship, high-grade ingredients, and precision-delivered nutrition across Hyderabad.
            </AppText>
            
            <View style={styles.badgeRow}>
              <View style={styles.propBadge}>
                <AppIcon name="shield" size={13} color={colors.accent} />
                <AppText variant="tiny" weight="bold" color={colors.accent} style={styles.badgeText}>
                  100% MACRA OPERATED
                </AppText>
              </View>
              <View style={styles.propBadge}>
                <AppIcon name="zap" size={13} color={colors.secondary} />
                <AppText variant="tiny" weight="bold" color={colors.secondary} style={styles.badgeText}>
                  FRESH ON-DEMAND
                </AppText>
              </View>
            </View>
          </View>

          {/* Column 2: Navigation Links */}
          <View style={styles.linksCol}>
            <AppText variant="caption" weight="heavy" color={colors.surface} style={styles.colHeader}>
              DISCOVER MACRA
            </AppText>
            {exploreLinks.map((item) => (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route)}
                style={styles.linkPressable}
                hitSlop={4}
              >
                <AppText variant="bodySmall" color={colors.textMuted} style={styles.linkText}>
                  {item.label}
                </AppText>
              </Pressable>
            ))}
          </View>

          {/* Column 3: Trust & Legal */}
          <View style={styles.linksCol}>
            <AppText variant="caption" weight="heavy" color={colors.surface} style={styles.colHeader}>
              TRUST & LEGAL
            </AppText>
            {policyLinks.map((item) => (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route)}
                style={styles.linkPressable}
                hitSlop={4}
              >
                <AppText variant="bodySmall" color={colors.textMuted} style={styles.linkText}>
                  {item.label}
                </AppText>
              </Pressable>
            ))}
          </View>

          {/* Column 4: Hyderabad Kitchen Hubs */}
          <View style={styles.hubsCol}>
            <AppText variant="caption" weight="heavy" color={colors.surface} style={styles.colHeader}>
              HYDERABAD KITCHEN HUBS
            </AppText>
            {hyderabadHubs.map((hub) => (
              <View key={hub.code} style={styles.hubItem}>
                <AppIcon name="map-pin" size={12} color={colors.accent} />
                <View style={styles.hubDetails}>
                  <AppText variant="caption" weight="bold" color={colors.textLight}>
                    {hub.name}
                  </AppText>
                  <AppText variant="tiny" color={colors.textMuted}>
                    {hub.area}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Bottom Section: Disclaimer & Copyright */}
        <View style={styles.bottomRow}>
          <AppText variant="tiny" color={colors.textMuted} style={styles.disclaimerText}>
            All food orders are prepared strictly inside proprietary Macra-owned cloud kitchens. Macra Food never aggregates 3rd-party restaurants. Pricing, GST calculations and packaging fees displayed in checkout are demo estimates.
          </AppText>
          <AppText variant="tiny" color={colors.textMuted} style={styles.copyrightText}>
            © {new Date().getFullYear()} Macra Food Inc. All rights reserved.
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footerRoot: {
    backgroundColor: colors.primary,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    width: '100%',
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
  },
  topColumns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  brandCol: {
    flex: 2,
    minWidth: 260,
  },
  brandBio: {
    marginTop: spacing.md,
    lineHeight: 20,
    maxWidth: 320,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  propBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  badgeText: {
    letterSpacing: 0.5,
  },
  linksCol: {
    flex: 1,
    minWidth: 140,
  },
  hubsCol: {
    flex: 1.5,
    minWidth: 220,
  },
  colHeader: {
    letterSpacing: 1.2,
    marginBottom: spacing.md,
  },
  linkPressable: {
    paddingVertical: 5,
  },
  linkText: {
    lineHeight: 18,
  },
  hubItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  hubDetails: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: spacing.xl,
  },
  bottomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  disclaimerText: {
    flex: 2,
    minWidth: 280,
    lineHeight: 16,
  },
  copyrightText: {
    flex: 1,
    minWidth: 200,
    textAlign: 'right',
  },
});

