import { writable, derived, get } from 'svelte/store';
import { stopsByDay } from './tripStore.js';
import { activeVehicle } from './vehicleStore.js';
import { routeLeg, routingProvider } from '../services/routingService.js';
import { legCost } from '../services/vehicleService.js';
import { legCacheKey, haversineKm } from '../utils/geo.js';

/**
 * Raw route results, keyed by provider-qualified leg key. They hold no
 * vehicle-dependent data (cost is derived below), so a vehicle change never
 * needs a recompute.
 * Map<legKey, {status:'loading'|'done'|'error', distanceKm?, durationMin?, geometry?, tollKm?, tollsExcluded?, provider?, estimated?, fallbackFrom?, error?}>
 */
export const legResults = writable(new Map());

const inflight = new Map();

/** Overnight/transfer legs shorter than this are the same place (e.g. the hotel repeated as day N+1's first stop). */
const TRANSFER_MIN_KM = 0.3;

function degraded(result) {
  return !result || result.status === 'error' || result.estimated || !!result.fallbackFrom;
}

function setResult(key, value) {
  legResults.update((map) => {
    const next = new Map(map);
    next.set(key, value);
    return next;
  });
}

/**
 * Starts (at most one) request for a leg unless a good result is already
 * there. Degraded results (estimate / other provider / error) are kept as-is
 * until an explicit retry, so a flaky service isn't hammered on every edit.
 */
function ensureLeg(a, b, { retry = false } = {}) {
  const provider = get(routingProvider);
  const avoidTolls = !!b.avoidTolls;
  const key = legCacheKey(a, b, avoidTolls, provider);
  if (inflight.has(key)) return;

  const existing = get(legResults).get(key);
  if (existing?.status === 'done' && !degraded(existing)) return;
  if (existing && !retry) return;

  if (existing?.status !== 'done') setResult(key, { status: 'loading' });

  const promise = routeLeg({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }, { avoidTolls })
    .then((result) => setResult(key, { status: 'done', ...result }))
    .catch((error) => setResult(key, { status: 'error', error }))
    .finally(() => inflight.delete(key));
  inflight.set(key, promise);
}

/** Every leg the current plan needs: consecutive stops of a day + overnight transfers. */
function plannedPairs(days) {
  const pairs = [];
  let carry = null; // last stop of the previous non-empty day
  for (const dayStops of days) {
    if (dayStops.length && carry && haversineKm(carry, dayStops[0]) >= TRANSFER_MIN_KM) {
      pairs.push([carry, dayStops[0]]);
    }
    for (let i = 0; i < dayStops.length - 1; i++) pairs.push([dayStops[i], dayStops[i + 1]]);
    if (dayStops.length) carry = dayStops[dayStops.length - 1];
  }
  return pairs;
}

function ensureAll(opts) {
  for (const [a, b] of plannedPairs(get(stopsByDay))) ensureLeg(a, b, opts);
}

/** Re-asks the routing services for legs that fell back to an estimate / another provider. */
export function recalculateRoutes() {
  ensureAll({ retry: true });
}

stopsByDay.subscribe(() => ensureAll());
routingProvider.subscribe(() => ensureAll());
if (typeof window !== 'undefined') window.addEventListener('online', recalculateRoutes);

function resolveLeg(from, to, results, provider, vehicle) {
  const key = legCacheKey(from, to, !!to.avoidTolls, provider);
  const result = results.get(key) ?? { status: 'loading' };
  const cost = result.status === 'done' && vehicle ? legCost(result.distanceKm, vehicle) : null;
  return { from, to, ...result, cost };
}

/** Per-day array of leg results aligned with consecutive stop pairs. */
export const dayLegs = derived([stopsByDay, legResults, activeVehicle, routingProvider], ([$days, $results, $vehicle, $provider]) =>
  $days.map((dayStops) => {
    const legs = [];
    for (let i = 0; i < dayStops.length - 1; i++) legs.push(resolveLeg(dayStops[i], dayStops[i + 1], $results, $provider, $vehicle));
    return legs;
  })
);

/**
 * Per-day transfer leg from the previous day's last stop to this day's first
 * stop (null when there is none, or when it is the same place).
 */
export const dayTransfers = derived([stopsByDay, legResults, activeVehicle, routingProvider], ([$days, $results, $vehicle, $provider]) => {
  let carry = null;
  return $days.map((dayStops) => {
    let transfer = null;
    if (dayStops.length && carry && haversineKm(carry, dayStops[0]) >= TRANSFER_MIN_KM) {
      transfer = resolveLeg(carry, dayStops[0], $results, $provider, $vehicle);
    }
    if (dayStops.length) carry = dayStops[dayStops.length - 1];
    return transfer;
  });
});

/** Per-day fuel + toll + combined totals, transfers included. */
export const dayTotals = derived([dayLegs, dayTransfers, stopsByDay], ([$dayLegs, $transfers, $days]) =>
  $dayLegs.map((legs, dayIdx) => {
    let distanceKm = 0;
    let durationMin = 0;
    let fuelCost = 0;
    let tollKm = 0;
    let pending = false;
    let hasEstimate = false;
    const all = $transfers[dayIdx] ? [$transfers[dayIdx], ...legs] : legs;
    for (const leg of all) {
      if (leg.status === 'loading') {
        pending = true;
        continue;
      }
      if (leg.status === 'error') continue;
      distanceKm += leg.distanceKm || 0;
      durationMin += leg.durationMin || 0;
      fuelCost += leg.cost?.total || 0;
      tollKm += leg.tollKm || 0;
      if (leg.estimated) hasEstimate = true;
    }
    const tollCost = ($days[dayIdx] ?? []).reduce((sum, stop) => sum + (Number(stop.tollCost) || 0), 0);
    return { distanceKm, durationMin, fuelCost, tollCost, tollKm, cost: fuelCost + tollCost, pending, hasEstimate };
  })
);

export const tripTotals = derived(dayTotals, ($dayTotals) =>
  $dayTotals.reduce(
    (acc, d) => ({
      distanceKm: acc.distanceKm + d.distanceKm,
      durationMin: acc.durationMin + d.durationMin,
      fuelCost: acc.fuelCost + d.fuelCost,
      tollCost: acc.tollCost + d.tollCost,
      tollKm: acc.tollKm + d.tollKm,
      cost: acc.cost + d.cost,
      pending: acc.pending || d.pending,
      hasEstimate: acc.hasEstimate || d.hasEstimate,
    }),
    { distanceKm: 0, durationMin: 0, fuelCost: 0, tollCost: 0, tollKm: 0, cost: 0, pending: false, hasEstimate: false }
  )
);

/** How many planned legs (incl. transfers) are still being computed, for loading indicators. */
export const routeProgress = derived([dayLegs, dayTransfers], ([$dayLegs, $transfers]) => {
  const all = [...$dayLegs.flat(), ...$transfers.filter(Boolean)];
  const loading = all.filter((l) => l.status === 'loading').length;
  return { total: all.length, loading, done: all.length - loading };
});
