// Thin abstraction over the geocoding/routing providers. The rest of the app
// only talks to this module.
//
// Routing: OpenRouteService when the user has configured an API key (real
// "no toll" routes + toll kilometres), the public OSRM demo otherwise. If ORS
// fails for any reason a leg degrades to OSRM, and if that fails too to a
// straight-line estimate — every result says which one it is.

import { writable, get } from 'svelte/store';
import * as nominatim from './nominatimProvider.js';
import * as osrm from './osrmProvider.js';
import * as ors from './orsProvider.js';
import { getOne, put } from '../db/database.js';
import { haversineKm, estimateDrivingMinutes, legCacheKey } from '../utils/geo.js';
import { RoutingError } from './errors.js';

export { RoutingError };

/** 'ors' when an API key is configured, otherwise 'osrm'. */
export const routingProvider = writable(/** @type {'ors'|'osrm'} */ ('osrm'));

/** Last notable provider problem (bad key, quota…), for the settings screen. */
export const routingIssue = writable(/** @type {null | {code: string, message: string, at: number}} */ (null));

let orsApiKey = '';

export function setOrsApiKey(key) {
  orsApiKey = (key ?? '').trim();
  routingIssue.set(null);
  routingProvider.set(orsApiKey ? 'ors' : 'osrm');
}

// --- request scheduling -----------------------------------------------------
// ORS' free plan allows 40 directions requests/minute; OSRM's demo is happier
// with a couple of parallel requests than with a burst of dozens.

function createLimiter({ concurrency, maxPerWindow = Infinity, windowMs = 60000 }) {
  let active = 0;
  const queue = [];
  const stamps = [];

  function pump() {
    while (active < concurrency && queue.length) {
      const now = Date.now();
      while (stamps.length && now - stamps[0] >= windowMs) stamps.shift();
      if (stamps.length >= maxPerWindow) {
        setTimeout(pump, windowMs - (now - stamps[0]) + 25);
        return;
      }
      const job = queue.shift();
      active++;
      stamps.push(now);
      job.fn().then(job.resolve, job.reject).finally(() => {
        active--;
        pump();
      });
    }
  }

  return {
    run(fn) {
      return new Promise((resolve, reject) => {
        queue.push({ fn, resolve, reject });
        pump();
      });
    },
  };
}

const limiters = {
  ors: createLimiter({ concurrency: 3, maxPerWindow: 36 }),
  osrm: createLimiter({ concurrency: 2 }),
};

// --- geocoding --------------------------------------------------------------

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

// --- routing ----------------------------------------------------------------

/**
 * Checks an ORS key with a tiny real request (a ~300 m route in Milan).
 * @returns {Promise<{ok: true} | {ok: false, message: string}>}
 */
export async function testOrsKey(key) {
  try {
    await ors.route(
      [
        { lat: 45.4642, lng: 9.19 },
        { lat: 45.4665, lng: 9.1895 },
      ],
      { apiKey: (key ?? '').trim() }
    );
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err?.message || 'Verifica non riuscita.' };
  }
}

/** One ORS request; "no toll" that ORS cannot satisfy degrades to the normal route. */
async function orsRoute(points, { signal, avoidTolls }) {
  try {
    return await ors.route(points, { apiKey: orsApiKey, signal, avoidTolls });
  } catch (err) {
    if (avoidTolls && err?.code === 'not_found') {
      const plain = await ors.route(points, { apiKey: orsApiKey, signal, avoidTolls: false });
      return { ...plain, tollsExcluded: false, tollAvoidFailed: true };
    }
    throw err;
  }
}

/**
 * Distance/duration/geometry for a single leg between two stops, cached in
 * IndexedDB per provider. Result extras:
 *  - provider: who computed it ('ors' | 'osrm' | 'estimate')
 *  - tollKm: tolled kilometres (ORS only, otherwise null)
 *  - tollsExcluded: true only if the route really avoids toll roads
 *  - fallbackFrom: 'ors' when ORS was configured but this leg came from elsewhere
 *  - estimated: straight-line fallback (never cached)
 */
export async function routeLeg(from, to, { signal, useCache = true, avoidTolls = false } = {}) {
  const wantsOrs = !!orsApiKey;
  const primary = wantsOrs ? 'ors' : 'osrm';
  const key = legCacheKey(from, to, avoidTolls, primary);

  if (useCache) {
    const cached = await getOne('routeLegs', key);
    if (cached) return { ...cached, provider: primary, estimated: false, fromCache: true };
  }

  const points = [from, to];
  let fallbackFrom = null;
  let fallbackError = null;

  if (wantsOrs) {
    try {
      const result = await limiters.ors.run(() => orsRoute(points, { signal, avoidTolls }));
      const record = { key, ...result, provider: 'ors', cachedAt: Date.now() };
      if (useCache) await put('routeLegs', record);
      return { ...result, provider: 'ors', estimated: false, fromCache: false };
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      fallbackFrom = 'ors';
      fallbackError = err instanceof RoutingError ? err : classifyUnknown(err);
      if (fallbackError.code === 'auth' || fallbackError.code === 'rate_limited') {
        routingIssue.set({ code: fallbackError.code, message: fallbackError.message, at: Date.now() });
      }
    }
  }

  const osrmKey = legCacheKey(from, to, false, 'osrm');
  try {
    if (useCache && wantsOrs) {
      const cached = await getOne('routeLegs', osrmKey);
      if (cached) return { ...cached, provider: 'osrm', estimated: false, fromCache: true, fallbackFrom, error: fallbackError };
    }
    const result = await limiters.osrm.run(() => osrm.route(points, { signal }));
    // Cached under the plain OSRM key: it's a normal OSRM route, whatever asked for it.
    if (useCache) await put('routeLegs', { key: osrmKey, ...result, provider: 'osrm', cachedAt: Date.now() });
    return { ...result, provider: 'osrm', estimated: false, fromCache: false, fallbackFrom, error: fallbackError };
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
      tollKm: null,
      tollsExcluded: false,
      provider: 'estimate',
      estimated: true,
      fallbackFrom,
      error: err instanceof RoutingError ? err : classifyUnknown(err),
    };
  }
}

/** True when this app instance currently routes through ORS. */
export function usingOrs() {
  return get(routingProvider) === 'ors';
}

function classifyUnknown(err) {
  return new RoutingError(err?.message || 'Errore imprevisto nel calcolo del percorso.', 'unknown');
}
