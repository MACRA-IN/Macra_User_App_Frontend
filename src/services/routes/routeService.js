/**
 * Route Service
 * Decodes server-supplied Google Routes polylines cleanly without exposing API keys
 * on the client and without fabricating straight-line road routes.
 */

export function decodePolyline(encoded) {
  if (!encoded || typeof encoded !== 'string') return [];
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      if (index >= encoded.length) break;
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return points;
}

export function resolveRouteCoordinates(route) {
  if (!route) return [];
  if (Array.isArray(route.coordinates) && route.coordinates.length > 1) {
    return route.coordinates
      .map((pt) => ({
        latitude: Number(pt.latitude ?? pt.lat),
        longitude: Number(pt.longitude ?? pt.lng),
      }))
      .filter((pt) => Number.isFinite(pt.latitude) && Number.isFinite(pt.longitude));
  }
  if (route.encodedPolyline) {
    return decodePolyline(route.encodedPolyline);
  }
  return [];
}

export default {
  decodePolyline,
  resolveRouteCoordinates,
};

