// Thin abstraction over the geocoding/routing providers. The rest of the app
// only talks to this module — swapping OSRM/Nominatim for a paid provider
// later means editing *this file plus the two provider modules*, nothing else.

import * as nominatim from './nominatimProvider.js';
import * as osrm from './osrmProvider.js';
import { getOne, put } from '../db/database.js';
import { haversineKm, estimateDrivingMinutes, legCacheKey } from '../utils/geo.js';
import { RoutingError } from './errors.js';

export { RoutingError };

/** @returns {Promise<Array<{label: string, lat: number, lng: number}>>} */
export function geocode(query, opts) {
  return nominatim.geocode(query, opts);
}

/** @returns {Promise<string | null>} */
export function reverseGeocode(lat, lng, opts) {
  return nominatim.reverseGeocode(lat, lng, opts);
}

/** @returns {Promise<string | null>} */
export function reverseGeocodePlace(lat, lng, opts) {
  return nominatim.reverseGeocodePlace(lat, lng, opts);
}

/** @returns {Promise<{countryCode: string, countryName: string} | null>} */
export function reverseGeocodeCountry(lat, lng, opts) {
  return nominatim.reverseGeocodeCountry(lat, lng, opts);
}

/**
 * Distance/duration/geometry for a single leg between two stops, cached in
 * IndexedDB. Falls back to a straight-line estimate (flagged `estimated`)
 * if the routing service is unreachable, so the UI always has a number.
 */
export async function routeLeg(from, to, { signal, useCache = true, avoidTolls = false } = {}) {
  const key = legCacheKey(from, to, avoidTolls);

  if (useCache) {
    const cached = await getOne('routeLegs', key);
    if (cached) return { ...cached, estimated: false, fromCache: true };
  }

  try {
    const result = await osrm.route([from, to], { signal, avoidTolls });
    const record = { key, ...result, cachedAt: Date.now() };
    if (useCache) await put('routeLegs', record);
    return { ...result, estimated: false, fromCache: false };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    const distanceKm = haversineKm(from, to);
    return {
      distanceKm,
      durationMin: estimateDrivingMinutes(distanceKm),
      geometry: [
        [from.lat, from.lng],
        [to.lat, to.lng],
      ],
      estimated: true,
      error: err instanceof RoutingError ? err : classifyUnknown(err),
    };
  }
}

/**
 * Full ordered-stop road route in one request (for the whole-trip map).
 * Falls back to straight segments between consecutive points on failure.
 */
export async function routeSequence(points, { signal, avoidTolls = false } = {}) {
  if (points.length < 2) return { distanceKm: 0, durationMin: 0, geometry: [], estimated: false };
  try {
    const result = await osrm.route(points, { signal, avoidTolls });
    return { ...result, estimated: false };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    let distanceKm = 0;
    for (let i = 0; i < points.length - 1; i++) distanceKm += haversineKm(points[i], points[i + 1]);
    return {
      distanceKm,
      durationMin: estimateDrivingMinutes(distanceKm),
      geometry: points.map((p) => [p.lat, p.lng]),
      estimated: true,
      error: err instanceof RoutingError ? err : classifyUnknown(err),
    };
  }
}

function classifyUnknown(err) {
  return new RoutingError(err?.message || 'Errore imprevisto nel calcolo del percorso.', 'unknown');
}
