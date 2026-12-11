/**
 * ScreenContainer - Responsive multiplatform screen layout wrapper
 * Automatically renders DesktopHeader & DesktopFooter on desktop/laptop displays,
 * wraps contents in centered responsive max-width container, and supports
 * mobile bottom navigation and platform safe areas.
 */

import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import useResponsive from '../../hooks/useResponsive';
import DesktopHeader from '../layout/DesktopHeader';
import DesktopFooter from '../layout/DesktopFooter';
import MobileBottomNav from '../layout/MobileBottomNav';
import FadeInView from './FadeInView';

export default function ScreenContainer({
  children,
  scrollable = false,
  safeArea = true,
  style,
  contentContainerStyle,
  refreshControl,
  header,
  footer,
  footerStyle,
  showDesktopHeader = true,
  showDesktopFooter = false,
  showBottomNav = false,
  maxWidth = 1280,
  edges = ['top', 'bottom', 'left', 'right'],
  animated = true,
}) {
  const { isDesktop, isTablet, isMobile } = useResponsive();
  const Container = safeArea ? SafeAreaView : View;

  const showDesktopNav = (isDesktop || isTablet) && showDesktopHeader;
  const showDesktopFoot = (isDesktop || isTablet) && showDesktopFooter;

  const contentBody = animated ? (
    <FadeInView style={styles.flex} duration={240} slideDistance={8}>
      {children}
    </FadeInView>
  ) : (
    children
  );

  const innerContent = scrollable ? (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={[
        styles.scrollContent,
        isDesktop && styles.desktopScrollContent,
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      <View style={[styles.responsiveConstraint, { maxWidth }]}>
        {contentBody}
      </View>
    </ScrollView>
  ) : (
    <View style={[styles.staticContent, contentContainerStyle]}>
      <View style={[styles.responsiveConstraint, styles.staticConstraint, { maxWidth }]}>
        {contentBody}
      </View>
    </View>
  );

  return (
    <Container
      edges={safeArea && (isMobile || Platform.OS === 'ios' || Platform.OS === 'android') ? edges : []}
      style={[styles.root, style]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Desktop Global Header (when on Desktop/Tablet and enabled) */}
        {showDesktopNav && <DesktopHeader maxWidth={maxWidth} />}

        {/* Custom Screen Header (e.g. mobile headers, detail headers) */}
        {header && <View style={styles.headerContainer}>{header}</View>}

        {/* Body */}
        <View style={styles.body}>{innerContent}</View>

        {/* Screen Specific Footer */}
        {footer && <View style={[styles.footerContainer, footerStyle]}>{footer}</View>}

        {/* Mobile Bottom Navigation (only on mobile viewports when requested) */}
        {isMobile && showBottomNav && <MobileBottomNav />}
      </KeyboardAvoidingView>
    </Container>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flex: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: colors.card,
    zIndex: 10,
  },
  body: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.xxxl,
  },
  desktopScrollContent: {
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  responsiveConstraint: {
    width: '100%',
    alignSelf: 'center',
  },
  staticConstraint: {
    flex: 1,
  },
  staticContent: {
    flex: 1,
    paddingHorizontal: spacing.screenPadding,
  },
  footerContainer: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.screenPadding,
    paddingVertical: spacing.md,
  },
});
