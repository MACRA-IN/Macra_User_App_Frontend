/**
 * useResponsive Hook
 * Provides dynamic viewport classification and layout utilities across Web, Tablet, and Mobile.
 */

import { useState, useEffect } from 'react';
import { Dimensions, Platform, useWindowDimensions } from 'react-native';

const BREAKPOINTS = {
  tablet: 768,
  desktop: 1024,
  wideDesktop: 1280,
};

export function useResponsive() {
  let rnDimensions = { width: 390, height: 844 };
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    rnDimensions = useWindowDimensions();
  } catch (e) {
    rnDimensions = Dimensions.get('window');
  }

  const [dimensions, setDimensions] = useState(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.innerWidth) {
      return { width: window.innerWidth, height: window.innerHeight };
    }
    return rnDimensions || Dimensions.get('window');
  });

  useEffect(() => {
    const handleUpdate = () => {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.innerWidth) {
        setDimensions({ width: window.innerWidth, height: window.innerHeight });
      } else {
        setDimensions(Dimensions.get('window'));
      }
    };

    handleUpdate();

    const subscription = Dimensions.addEventListener('change', ({ window: win }) => {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.innerWidth) {
        setDimensions({ width: window.innerWidth, height: window.innerHeight });
      } else {
        setDimensions(win);
      }
    });

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('resize', handleUpdate);
    }

    return () => {
      subscription?.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('resize', handleUpdate);
      }
    };
  }, []);

  const width = dimensions?.width || rnDimensions?.width || 390;
  const height = dimensions?.height || rnDimensions?.height || 844;

  const isMobile = width < BREAKPOINTS.tablet;
  const isTablet = width >= BREAKPOINTS.tablet && width < BREAKPOINTS.desktop;
  const isDesktop = width >= BREAKPOINTS.desktop;
  const isWide = width >= BREAKPOINTS.wideDesktop;

  // Grid columns calculator for responsive card listings:
  // Mobile (<768px): 2 columns (two in a row)
  // Tablet (768px - 1023px): 2 columns
  // Desktop (1024px - 1279px): 3 columns
  // Wide Desktop (>=1280px): 4 columns
  let gridColumns = 2;
  if (width >= BREAKPOINTS.wideDesktop) {
    gridColumns = 4;
  } else if (width >= BREAKPOINTS.desktop) {
    gridColumns = 3;
  } else if (width >= BREAKPOINTS.tablet) {
    gridColumns = 2;
  } else {
    gridColumns = 2;
  }

  const maxContentWidth = Math.min(width, 1280);

  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isWide,
    gridColumns,
    maxContentWidth,
    isWeb: Platform.OS === 'web',
  };
}

export default useResponsive;

