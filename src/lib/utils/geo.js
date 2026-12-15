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

/**
 * Cache key for a leg. Results differ per provider (only OpenRouteService can
 * honour "no toll" and report toll km), so the provider is part of the key;
 * the original OSRM keys are left unchanged so existing caches stay valid.
 */
export function legCacheKey(from, to, avoidTolls = false, provider = 'osrm') {
  const round = (n) => n.toFixed(5);
  const suffix = (avoidTolls ? '|no-toll' : '') + (provider === 'osrm' ? '' : `|${provider}`);
  return `${round(from.lat)},${round(from.lng)}|${round(to.lat)},${round(to.lng)}${suffix}`;
}

/** Length in km of a [lat,lng] polyline. */
export function pathLengthKm(geometry) {
  let total = 0;
  for (let i = 0; i < geometry.length - 1; i++) {
    total += haversineKm({ lat: geometry[i][0], lng: geometry[i][1] }, { lat: geometry[i + 1][0], lng: geometry[i + 1][1] });
  }
  return total;
}

/**
 * Point at a given fraction (0-1) of the total distance along a polyline,
 * walking its segments cumulatively. Used to place a "take a break around
 * here" marker partway through a long leg's real route geometry.
 * @param {Array<[number, number]>} geometry [lat, lng] pairs
 * @returns {{lat: number, lng: number} | null}
 */
export function pointAlongPath(geometry, fraction) {
  if (!geometry || geometry.length < 2) return null;
  const clamped = Math.min(1, Math.max(0, fraction));

  const segments = [];
  let total = 0;
  for (let i = 0; i < geometry.length - 1; i++) {
    const a = { lat: geometry[i][0], lng: geometry[i][1] };
    const b = { lat: geometry[i + 1][0], lng: geometry[i + 1][1] };
    const d = haversineKm(a, b);
    segments.push({ a, b, d });
    total += d;
  }
  if (total === 0) return segments[0].a;

  let remaining = total * clamped;
  for (const seg of segments) {
    if (remaining <= seg.d) {
      const t = seg.d === 0 ? 0 : remaining / seg.d;
      return { lat: seg.a.lat + (seg.b.lat - seg.a.lat) * t, lng: seg.a.lng + (seg.b.lng - seg.a.lng) * t };
    }
    remaining -= seg.d;
  }
  return segments[segments.length - 1].b;
}
