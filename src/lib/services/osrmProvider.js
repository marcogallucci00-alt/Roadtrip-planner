import { RoutingError, classifyFetchError } from './errors.js';

const BASE_URL = 'https://router.project-osrm.org';
const DEFAULT_TIMEOUT_MS = 12000;

function toGeoJsonCoord(point) {
  return `${point.lng},${point.lat}`;
}

/**
 * Requests a driving route across an ordered list of points (>= 2).
 * The public OSRM demo server can hang (especially on multi-waypoint
 * requests), so every request races against an internal timeout — without
 * it, a stalled request would leave the caller's fallback logic waiting
 * forever instead of degrading to a straight-line estimate.
 *
 * The demo server cannot exclude toll roads (it answers "Exclude flag
 * combination is not supported"), so this provider never tries: the route it
 * returns always has `tollsExcluded: false`, and callers that need a real
 * toll-free route must use OpenRouteService.
 * @param {{signal?: AbortSignal, timeoutMs?: number}} [opts]
 * @returns {Promise<{distanceKm: number, durationMin: number, geometry: Array<[number, number]>, tollKm: null, tollsExcluded: false}>}
 */
export async function route(points, { signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  if (points.length < 2) throw new RoutingError('Servono almeno due punti.', 'unknown');

  const coords = points.map(toGeoJsonCoord).join(';');
  const url = `${BASE_URL}/route/v1/driving/${coords}?overview=full&geometries=geojson`;

  const internalController = new AbortController();
  const timeoutId = setTimeout(() => internalController.abort(), timeoutMs);
  const onExternalAbort = () => internalController.abort();
  signal?.addEventListener('abort', onExternalAbort);

  let response;
  try {
    response = await fetch(url, { signal: internalController.signal });
  } catch (err) {
    if (signal?.aborted) throw err; // caller-initiated cancellation: propagate as-is
    if (err?.name === 'AbortError') {
      throw new RoutingError('Il servizio di routing non ha risposto in tempo.', 'network');
    }
    throw classifyFetchError(err);
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }

  if (!response.ok) throw classifyFetchError(null, response);

  const data = await response.json();
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new RoutingError('Nessun percorso stradale trovato tra i punti indicati.', 'not_found');
  }

  const best = data.routes[0];
  return {
    distanceKm: best.distance / 1000,
    durationMin: best.duration / 60,
    geometry: best.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    tollKm: null,
    tollsExcluded: false,
  };
}
