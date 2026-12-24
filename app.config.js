/**
 * Dynamic Expo config on top of app.json.
 *
 * Native Google Maps keys come from EAS environment variables (never commit them):
 *   GOOGLE_MAPS_ANDROID_API_KEY  (Maps SDK for Android, restricted to com.macra.food + SHA-1)
 *   GOOGLE_MAPS_IOS_API_KEY      (Maps SDK for iOS, restricted to bundle id com.macra.food)
 *
 * The react-native-maps plugin is added only when a key exists. A Google map without
 * a key crashes on Android, so extra.nativeMaps tells the app which platforms have one;
 * without it the location picker keeps the Leaflet map (RealMapView).
 */

module.exports = ({ config }) => {
  const androidKey = (process.env.GOOGLE_MAPS_ANDROID_API_KEY || '').trim();
  const iosKey = (process.env.GOOGLE_MAPS_IOS_API_KEY || '').trim();

  const plugins = [...(config.plugins || [])].filter(
    (p) => (Array.isArray(p) ? p[0] : p) !== 'react-native-maps'
  );
  if (androidKey || iosKey) {
    plugins.push([
      'react-native-maps',
      {
        ...(androidKey ? { androidGoogleMapsApiKey: androidKey } : {}),
        ...(iosKey ? { iosGoogleMapsApiKey: iosKey } : {}),
      },
    ]);
  }

  return {
    ...config,
    plugins,
    extra: {
      ...(config.extra || {}),
      nativeMaps: {
        android: Boolean(androidKey),
        ios: Boolean(iosKey),
      },
    },
  };
};
