/**
 * Map helpers for the location picker (pure; tested in tests/batch6-map.test.mjs).
 */

/** Web-mercator zoom -> region deltas for a view of about viewportPx pixels. */
export function zoomToDelta(zoom = 18.5, viewportPx = 400) {
  const span = (360 * viewportPx) / (256 * Math.pow(2, zoom));
  return { latitudeDelta: span, longitudeDelta: span };
}

/** Region deltas -> approximate zoom (inverse of zoomToDelta). */
export function deltaToZoom(longitudeDelta, viewportPx = 400) {
  if (!(longitudeDelta > 0)) return 18.5;
  return Math.log2((360 * viewportPx) / (256 * longitudeDelta));
}

/** '12.97160,77.59460': coordinates rounded to 5 decimals (about 1 m). */
export function coordKey(latitude, longitude, decimals = 5) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  return `${lat.toFixed(decimals)},${lng.toFixed(decimals)}`;
}

/** True when two points are within epsilon degrees (default about 1 m). */
export function sameCoord(a, b, epsilon = 1e-5) {
  if (!a || !b) return false;
  return Math.abs(Number(a.latitude) - Number(b.latitude)) <= epsilon
    && Math.abs(Number(a.longitude) - Number(b.longitude)) <= epsilon;
}

export function isValidCoord(latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  return Number.isFinite(lat) && Number.isFinite(lng)
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    && !(lat === 0 && lng === 0);
}

/** Small least-recently-used cache (Map keeps insertion order). */
export class LruCache {
  constructor(limit = 50) {
    this.limit = limit;
    this.map = new Map();
  }

  get(key) {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  set(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.limit) this.map.delete(this.map.keys().next().value);
    return value;
  }

  has(key) {
    return this.map.has(key);
  }

  get size() {
    return this.map.size;
  }

  clear() {
    this.map.clear();
  }
}

/** Is the native Google map enabled? EXPO_PUBLIC_NATIVE_MAP, default true. */
export function nativeMapEnabled(flag) {
  if (flag == null || flag === '') return true;
  return !/^(0|false|no|off)$/i.test(String(flag).trim());
}

/** Distance in metres between two points (haversine). */
export function distanceMeters(a, b) {
  if (!a || !b) return Infinity;
  const R = 6371000;
  const toRad = (d) => (Number(d) * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Text for the "use my location" problems on the map picker. */
export function gpsNoticeFor(kind) {
  switch (kind) {
    case 'permission':
      return { title: 'Location permission is off', body: 'Allow location in Settings, or move the pin to your door.', action: 'settings' };
    case 'gps-off':
      return { title: 'Device location is turned off', body: 'Turn on location (GPS) to jump to where you are, or move the pin.', action: null };
    case 'timeout':
      return { title: "Couldn't find your location", body: 'Move the pin or search for your building instead.', action: null };
    default:
      return null;
  }
}
