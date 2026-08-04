const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/** Great-circle distance in km. Used as an offline fallback when OSRM is unreachable. */
export function haversineKm(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rough driving-time estimate (minutes) from straight-line km, used only as a last-resort fallback. */
export function estimateDrivingMinutes(km) {
  const AVG_SPEED_KMH = 65;
  return (km / AVG_SPEED_KMH) * 60;
}

export function legCacheKey(from, to, avoidTolls = false) {
  const round = (n) => n.toFixed(5);
  const suffix = avoidTolls ? '|no-toll' : '';
  return `${round(from.lat)},${round(from.lng)}|${round(to.lat)},${round(to.lng)}${suffix}`;
}
