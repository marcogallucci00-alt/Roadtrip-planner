import { RoutingError, classifyFetchError } from './errors.js';

const BASE_URL = 'https://nominatim.openstreetmap.org';
const DEFAULT_TIMEOUT_MS = 10000;

// Nominatim's usage policy caps public demo-server traffic at ~1 req/sec.
// We serialize every call through this queue so bursts (typeahead, retries)
// never exceed that, regardless of how many callers fire at once.
let lastRequestAt = 0;
const MIN_INTERVAL_MS = 1100;
let queue = Promise.resolve();

function throttled(fn) {
  const run = queue.then(async () => {
    const wait = Math.max(0, lastRequestAt + MIN_INTERVAL_MS - Date.now());
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastRequestAt = Date.now();
    return fn();
  });
  queue = run.catch(() => {});
  return run;
}

async function request(path, params, signal) {
  const url = new URL(path, BASE_URL);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  // Race against an internal timeout so a stalled public server can't hang
  // the caller forever; distinguish that from a caller-initiated abort.
  const internalController = new AbortController();
  const timeoutId = setTimeout(() => internalController.abort(), DEFAULT_TIMEOUT_MS);
  const onExternalAbort = () => internalController.abort();
  signal?.addEventListener('abort', onExternalAbort);

  let response;
  try {
    response = await throttled(() =>
      fetch(url, { signal: internalController.signal, headers: { Accept: 'application/json' } })
    );
  } catch (err) {
    if (signal?.aborted) throw err;
    if (err?.name === 'AbortError') {
      throw new RoutingError('Il servizio di ricerca non ha risposto in tempo.', 'network');
    }
    throw classifyFetchError(err);
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
  if (!response.ok) throw classifyFetchError(null, response);
  return response.json();
}

/** @returns {Promise<Array<{label: string, lat: number, lng: number}>>} */
export async function geocode(query, { signal } = {}) {
  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 3) return [];
  const results = await request(
    '/search',
    { q: trimmed, format: 'jsonv2', addressdetails: '0', limit: '6' },
    signal
  );
  return results.map((r) => ({
    label: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}

/** @returns {Promise<string | null>} */
export async function reverseGeocode(lat, lng, { signal } = {}) {
  try {
    const result = await request('/reverse', { lat, lon: lng, format: 'jsonv2' }, signal);
    return result?.display_name ?? null;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    if (err instanceof RoutingError) return null;
    throw err;
  }
}

/** Short place name (town/village level, not a full street address) for a point. @returns {Promise<string | null>} */
export async function reverseGeocodePlace(lat, lng, { signal } = {}) {
  try {
    // zoom=10 biases Nominatim toward resolving a town/city rather than an
    // exact address — right for "the break stop is roughly around here".
    const result = await request('/reverse', { lat, lon: lng, format: 'jsonv2', addressdetails: '1', zoom: '10' }, signal);
    const addr = result?.address;
    if (!addr) return null;
    return addr.city || addr.town || addr.village || addr.hamlet || addr.suburb || addr.county || result.display_name?.split(',')[0] || null;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    if (err instanceof RoutingError) return null;
    throw err;
  }
}

/** @returns {Promise<{countryCode: string, countryName: string} | null>} */
export async function reverseGeocodeCountry(lat, lng, { signal } = {}) {
  try {
    const result = await request('/reverse', { lat, lon: lng, format: 'jsonv2', addressdetails: '1' }, signal);
    const code = result?.address?.country_code;
    const name = result?.address?.country;
    if (!code) return null;
    return { countryCode: code.toUpperCase(), countryName: name ?? code.toUpperCase() };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    if (err instanceof RoutingError) return null;
    throw err;
  }
}
