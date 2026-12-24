/**
 * Location picker map on Android / iOS.
 *
 * Uses the native Google map when EXPO_PUBLIC_NATIVE_MAP is not 'false' AND this
 * build was made with a Maps key for the platform (app.config.js extra.nativeMaps);
 * a Google map without a key crashes on Android. Otherwise keeps the Leaflet
 * WebView (RealMapView) as before.
 */
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import ENV from '../../config/env';
import RealMapView from '../common/RealMapView';
import { nativeMapEnabled } from '../../utils/mapGeo';

function pickMap() {
  const configured = Boolean(Constants.expoConfig?.extra?.nativeMaps?.[Platform.OS]);
  if (!nativeMapEnabled(ENV.nativeMapFlag) || !configured) return { map: RealMapView, native: false };
  try {
    return { map: require('./NativeMapView').default, native: true };
  } catch (_) {
    return { map: RealMapView, native: false };
  }
}

const picked = pickMap();
export const usesNativeMap = picked.native;
export default picked.map;
