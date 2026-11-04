/**
 * LottieBannerCarousel Component
 * Multi-slide dynamic promotional banner carousel supporting multiple Lottie animations
 * with automatic progression, manual touch swiping, custom per-slide positioning offsets,
 * adaptive pagination indicators, desktop chevrons, and seamless canopy integration.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import LottieBanner from './LottieBanner';
import AppIcon from './AppIcon';
import { isReducedMotion } from '../../theme/motion';
import { colors, shadows } from '../../theme';

export const BANNER_CAMPAIGNS = [
  {
    id: 'campaign-your-healthy-start',
    title: 'Your Healthy Start',
    backgroundColor: '#043B2C',
    animationData: require('../../../assets/macra-yourhealth-lottie.json'),
    fallbackSource: require('../../../assets/promo_banner_50off.jpg'),
    actionRoute: { pathname: '/catalogue', params: { coupon: 'TRY50' } },
    accessibilityLabel: 'Macra Your Healthy Start: 50% off on your first order with code MACRA50',
  },
  {
    id: 'campaign-perfect-bowl',
    title: 'Build Your Perfect Bowl',
    backgroundColor: '#F7F2E7',
    animationData: require('../../../assets/macra-perfectbowl-lottie.json'),
    fallbackSource: require('../../../assets/promo_banner_full_canopy.jpg'),
    actionRoute: { pathname: '/catalogue', params: { category: 'protein-bowls' } },
    accessibilityLabel: 'Build Your Perfect Bowl: Customizable high protein and low carb clean nutrition',
  },
  {
    id: 'campaign-eat-better',
    title: 'Eat Better. Feel Better.',
    backgroundColor: '#0B1F3A',
    animationData: require('../../../assets/macra-eatbetter-lottie.json'),
    fallbackSource: require('../../../assets/promo_banner_50off.jpg'),
    actionRoute: { pathname: '/catalogue' },
    accessibilityLabel: 'Eat Better Feel Better: Good food every day with fresh balanced ingredients',
  },
];

const AUTO_SLIDE_INTERVAL = 4500; // 4.5 seconds

export default function LottieBannerCarousel({
  campaigns = BANNER_CAMPAIGNS,
  containerWidth,
  isDesktop = false,
  style,
  onSlideChange,
}) {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const scrollViewRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const autoPlayTimerRef = useRef(null);
  const reducedMotion = isReducedMotion();

  // Slide width matches container (or full window on mobile, max 960 on desktop)
  const effectiveWidth = containerWidth || (isDesktop ? Math.min(windowWidth, 960) : windowWidth);

  // Notify parent of slide change
  const updateActiveIndex = useCallback(
    (index) => {
      const targetIndex = Math.max(0, Math.min(index, campaigns.length - 1));
      setActiveIndex(targetIndex);
      onSlideChange?.(campaigns[targetIndex], targetIndex);
    },
    [campaigns, onSlideChange]
  );

  // Programmatic scroll to index
  const scrollToIndex = useCallback(
    (index, animated = true) => {
      const targetIndex = Math.max(0, Math.min(index, campaigns.length - 1));
      scrollViewRef.current?.scrollTo({
        x: targetIndex * effectiveWidth,
        animated,
      });
      updateActiveIndex(targetIndex);
    },
    [effectiveWidth, campaigns.length, updateActiveIndex]
  );

  // Auto-play timer
  useEffect(() => {
    if (reducedMotion || isInteracting || campaigns.length <= 1) {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
      return;
    }

    autoPlayTimerRef.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % campaigns.length;
        scrollViewRef.current?.scrollTo({
          x: next * effectiveWidth,
          animated: true,
        });
        updateActiveIndex(next);
        return next;
      });
    }, AUTO_SLIDE_INTERVAL);

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [reducedMotion, isInteracting, effectiveWidth, campaigns, updateActiveIndex]);

  // Fast real-time scroll tracking so color switching is immediate
  const handleScroll = useCallback(
    (e) => {
      const offsetX = e.nativeEvent?.contentOffset?.x || 0;
      if (effectiveWidth <= 0) return;
      const index = Math.round(offsetX / effectiveWidth);
      if (index >= 0 && index < campaigns.length && index !== activeIndex) {
        updateActiveIndex(index);
      }
    },
    [effectiveWidth, campaigns.length, activeIndex, updateActiveIndex]
  );

  // Handle final scroll settlement
  const handleScrollEnd = useCallback(
    (e) => {
      const offsetX = e.nativeEvent?.contentOffset?.x || 0;
      if (effectiveWidth <= 0) return;
      const index = Math.round(offsetX / effectiveWidth);
      if (index >= 0 && index < campaigns.length) {
        updateActiveIndex(index);
      }
      setIsInteracting(false);
    },
    [effectiveWidth, campaigns.length, updateActiveIndex]
  );

  const handleBannerPress = (campaign) => {
    if (campaign?.actionRoute) {
      router.push(campaign.actionRoute);
    }
  };

  const currentCampaign = campaigns[activeIndex] || campaigns[0];
  const isDarkSlide = currentCampaign?.backgroundColor === '#0B1F3A';

  return (
    <View style={[styles.carouselContainer, style]}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onScrollBeginDrag={() => setIsInteracting(true)}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={() => {
          setTimeout(() => setIsInteracting(false), 2000);
        }}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {campaigns.map((item, index) => (
          <Pressable
            key={item.id || index}
            onPress={() => handleBannerPress(item)}
            style={({ pressed }) => [
              styles.slide,
              {
                width: effectiveWidth,
                backgroundColor: item.backgroundColor,
              },
              pressed && { opacity: 0.95 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={item.accessibilityLabel}
          >
            <View style={styles.bannerImage}>
              <LottieBanner
                animationData={item.animationData}
                fallbackSource={item.fallbackSource}
                style={styles.bannerImage}
                contentStyle={styles.bannerImage}
              />
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Adaptive Pagination Indicators */}
      {campaigns.length > 1 && (
        <View style={styles.paginationContainer} pointerEvents="box-none">
          {campaigns.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <Pressable
                key={item.id || idx}
                onPress={() => scrollToIndex(idx)}
                hitSlop={8}
                style={[
                  styles.paginationDot,
                  isActive
                    ? [styles.paginationDotActive, { backgroundColor: isDarkSlide ? colors.mintGlow : colors.primary }]
                    : [styles.paginationDotInactive, { backgroundColor: isDarkSlide ? 'rgba(255, 255, 255, 0.40)' : 'rgba(0, 0, 0, 0.22)' }],
                ]}
                accessibilityLabel={`Go to banner slide ${idx + 1} of ${campaigns.length}`}
              />
            );
          })}
        </View>
      )}

      {/* Desktop Navigation Chevrons */}
      {isDesktop && campaigns.length > 1 && (
        <>
          {activeIndex > 0 && (
            <Pressable
              onPress={() => scrollToIndex(activeIndex - 1)}
              style={[styles.desktopChevronBtn, styles.desktopChevronLeft]}
              hitSlop={8}
              accessibilityLabel="Previous slide"
            >
              <AppIcon name="chevron-left" size={18} color="#000000" />
            </Pressable>
          )}

          {activeIndex < campaigns.length - 1 && (
            <Pressable
              onPress={() => scrollToIndex(activeIndex + 1)}
              style={[styles.desktopChevronBtn, styles.desktopChevronRight]}
              hitSlop={8}
              accessibilityLabel="Next slide"
            >
              <AppIcon name="chevron-right" size={18} color="#000000" />
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  carouselContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  scrollView: {
    width: '100%',
    height: '100%',
  },
  scrollContent: {
    flexDirection: 'row',
  },
  slide: {
    height: '100%',
    overflow: 'hidden',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  paginationContainer: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    zIndex: 3,
  },
  paginationDot: {
    height: 6,
    borderRadius: 3,
  },
  paginationDotActive: {
    width: 22,
  },
  paginationDotInactive: {
    width: 6,
  },
  desktopChevronBtn: {
    position: 'absolute',
    top: '55%',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
    ...shadows.card,
  },
  desktopChevronLeft: {
    left: 14,
  },
  desktopChevronRight: {
    right: 14,
  },
});
