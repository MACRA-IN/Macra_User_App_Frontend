/**
 * MobileBottomNav Component
 * Fixed bottom navigation bar for mobile app experience.
 * Supports active route indicator, haptic feedback hooks, and clean vector icons.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import AppText from '../common/AppText';
import AppIcon from '../common/AppIcon';
import { fontMetrics } from '../../theme/typography';

export default function MobileBottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  const tabs = [
    { label: 'Home', route: '/home', icon: 'home' },
    { label: 'Explore', route: '/search', icon: 'search' },
    { label: 'Orders', route: '/orders', icon: 'package' },
    { label: 'Saved', route: '/favourites', icon: 'heart' },
    { label: 'Profile', route: '/profile', icon: 'user' },
  ];

  const isTabActive = (route) => {
    if (route === '/home') {
      return pathname === '/home' || pathname === '/';
    }
    return pathname.startsWith(route);
  };

  return (
    <View style={styles.navRoot}>
      <View style={styles.innerContainer}>
        {tabs.map((tab) => {
          const active = isTabActive(tab.route);
          const iconColor = active ? colors.forest : colors.muted;
          const labelColor = active ? colors.forest : colors.muted;

          return (
            <Pressable
              key={tab.route}
              onPress={() => router.push(tab.route)}
              style={styles.tabItem}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
            >
              <View style={[styles.iconWrapper, active && styles.activeIconWrapper]}>
                <AppIcon name={tab.icon} size={20} color={iconColor} />
              </View>
              <AppText
                fixedScale
                variant="tiny"
                weight={active ? 'bold' : 'medium'}
                color={labelColor}
                style={styles.tabLabel}
              >
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navRoot: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: 68,
    justifyContent: 'center',
    paddingHorizontal: 26,
    elevation: 4,
    shadowColor: colors.forest,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 2,
  },
  iconWrapper: {
    width: 34,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  activeIconWrapper: {
    backgroundColor: colors.softGreen,
  },
  tabLabel: {
    marginTop: 2,
    ...fontMetrics('micro'),
  },
});

