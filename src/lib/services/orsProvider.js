import { RoutingError, classifyFetchError } from './errors.js';
import { haversineKm } from '../utils/geo.js';

// OpenRouteService (https://openrouteservice.org) — the only provider in the
// app that can really exclude toll roads and report which part of a route is
// tolled. It needs a (free) API key, which the user pastes in Impostazioni and
// which never leaves their device except in the Authorization header sent
// straight to api.heigit.org.
// NB: the old host api.openrouteservice.org is gone (HTTP 410 since Nov 2026);
// the API now lives under api.heigit.org/openrouteservice/.
const URL = 'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson';
const DEFAULT_TIMEOUT_MS = 15000;

/**
 * @param {Array<{lat:number,lng:number}>} points ordered waypoints (>= 2)
 * @param {{apiKey: string, signal?: AbortSignal, timeoutMs?: number, avoidTolls?: boolean}} opts
 * @returns {Promise<{distanceKm:number, durationMin:number, geometry:Array<[number,number]>, tollKm:number|null, tollsExcluded:boolean}>}
 */
export async function route(points, { apiKey, signal, timeoutMs = DEFAULT_TIMEOUT_MS, avoidTolls = false } = {}) {
  if (points.length < 2) throw new RoutingError('Servono almeno due punti.', 'unknown');
  if (!apiKey) throw new RoutingError('Chiave OpenRouteService mancante.', 'auth');

  const body = {
    coordinates: points.map((p) => [p.lng, p.lat]),
    // -1 = no snapping limit: without it ORS rejects stops that are more
    // than 350 m from a road (a pin on a lake shore, a mountain pass…).
    radiuses: points.map(() => -1),
    instructions: false,
    extra_info: ['tollways'],
  };
  if (avoidTolls) body.options = { avoid_features: ['tollways'] };

  const internal = new AbortController();
  const timeoutId = setTimeout(() => internal.abort(), timeoutMs);
  const onExternalAbort = () => internal.abort();
  signal?.addEventListener('abort', onExternalAbort);

  let response;
  try {
    response = await fetch(URL, {
      method: 'POST',
      headers: {
        Authorization: apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/geo+json, application/json',
      },
      body: JSON.stringify(body),
      signal: internal.signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    if (err?.name === 'AbortError') throw new RoutingError('OpenRouteService non ha risposto in tempo.', 'network');
    throw classifyFetchError(err);
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }

  if (!response.ok) throw await classifyOrsError(response);

  const data = await response.json();
  return parseResponse(data, avoidTolls);
}

async function classifyOrsError(response) {
  let code = null;
  let message = '';
  try {
    const data = await response.json();
    code = data?.error?.code ?? null;
    message = data?.error?.message ?? (typeof data?.error === 'string' ? data.error : '');
  } catch {
    // body not JSON: fall back to the status alone
  }
  if (response.status === 401 || response.status === 403) {
    return new RoutingError('Chiave OpenRouteService non valida o senza i permessi necessari.', 'auth');
  }
  if (response.status === 429) {
    return new RoutingError('Quota OpenRouteService esaurita (limite al minuto o al giorno).', 'rate_limited');
  }
  // 2009 = route not found, 2010 = no routable point near a coordinate
  if (response.status === 404 || code === 2009 || code === 2010) {
    return new RoutingError(message || 'Nessun percorso stradale trovato tra i punti indicati.', 'not_found');
  }
  return new RoutingError(message || `OpenRouteService ha risposto con errore (${response.status}).`, 'network');
}

/** Exported for tests: converts an ORS GeoJSON directions response. */
export function parseResponse(data, avoidTolls = false) {
  const feature = data?.features?.[0];
  const coords = feature?.geometry?.coordinates;
  const summary = feature?.properties?.summary;
  if (!coords?.length || !summary) {
    throw new RoutingError('Risposta di OpenRouteService non valida.', 'network');
  }

  const geometry = coords.map(([lng, lat]) => [lat, lng]);
  return {
    distanceKm: summary.distance / 1000,
    durationMin: summary.duration / 60,
    geometry,
    tollKm: tollKmFromExtras(feature.properties.extras?.tollways?.values, geometry),
    tollsExcluded: avoidTolls,
  };
}

/**
 * ORS reports the "tollways" extra as [fromIdx, toIdx, flag] ranges over the
 * geometry's coordinates (flag 1 = tolled). Sums the length of the tolled ranges.
 */
function tollKmFromExtras(values, geometry) {
  if (!Array.isArray(values)) return null;
  let km = 0;
  for (const [from, to, flag] of values) {
    if (flag !== 1) continue;
    for (let i = from; i < to && i < geometry.length - 1; i++) {
      km += haversineKm(
        { lat: geometry[i][0], lng: geometry[i][1] },
        { lat: geometry[i + 1][0], lng: geometry[i + 1][1] }
      );
    }
  }
  return km;
}
