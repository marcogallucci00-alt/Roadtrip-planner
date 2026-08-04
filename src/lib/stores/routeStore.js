import { writable, derived, get } from 'svelte/store';
import { stopsByDay, currentTrip } from './tripStore.js';
import { activeVehicle } from './vehicleStore.js';
import { routeLeg } from '../services/routingService.js';
import { legCost } from '../services/vehicleService.js';
import { legCacheKey } from '../utils/geo.js';

/** Map<legKey, {status:'loading'|'done'|'error', distanceKm?, durationMin?, cost?, estimated?, error?}> */
export const legResults = writable(new Map());

let token = 0;

async function recompute(daysGroups, vehicle, avoidTolls) {
  const myToken = ++token;
  const pairs = [];
  for (const dayStops of daysGroups) {
    for (let i = 0; i < dayStops.length - 1; i++) pairs.push([dayStops[i], dayStops[i + 1]]);
  }

  legResults.update((map) => {
    const next = new Map(map);
    for (const [a, b] of pairs) {
      const key = legCacheKey(a, b, avoidTolls);
      if (!next.has(key)) next.set(key, { status: 'loading' });
    }
    return next;
  });

  for (const [a, b] of pairs) {
    if (myToken !== token) return;
    const key = legCacheKey(a, b, avoidTolls);
    const existing = get(legResults).get(key);
    if (existing?.status === 'done' && existing.vehicleId === vehicle?.id) continue;

    try {
      const result = await routeLeg({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }, { avoidTolls });
      if (myToken !== token) return;
      const cost = vehicle ? legCost(result.distanceKm, vehicle) : null;
      legResults.update((map) => {
        const next = new Map(map);
        next.set(key, { status: 'done', ...result, cost, vehicleId: vehicle?.id ?? null });
        return next;
      });
    } catch (err) {
      if (myToken !== token) return;
      legResults.update((map) => {
        const next = new Map(map);
        next.set(key, { status: 'error', error: err });
        return next;
      });
    }
  }
}

function triggerRecompute() {
  recompute(get(stopsByDay), get(activeVehicle), !!get(currentTrip)?.avoidTolls);
}

stopsByDay.subscribe(triggerRecompute);
activeVehicle.subscribe(triggerRecompute);
currentTrip.subscribe((trip) => {
  // Only re-trigger when the avoidTolls flag itself actually changes —
  // currentTrip fires on every trip field edit, and re-routing on every
  // unrelated change (name, dates, vehicle...) would be wasteful.
  const value = !!trip?.avoidTolls;
  if (value !== triggerRecompute._lastAvoidTolls) {
    triggerRecompute._lastAvoidTolls = value;
    triggerRecompute();
  }
});

/** Per-day array of leg results aligned with consecutive stop pairs. */
export const dayLegs = derived([stopsByDay, legResults, currentTrip], ([$days, $legs, $trip]) =>
  $days.map((dayStops) => {
    const legs = [];
    const avoidTolls = !!$trip?.avoidTolls;
    for (let i = 0; i < dayStops.length - 1; i++) {
      const key = legCacheKey(dayStops[i], dayStops[i + 1], avoidTolls);
      legs.push({ from: dayStops[i], to: dayStops[i + 1], ...($legs.get(key) ?? { status: 'loading' }) });
    }
    return legs;
  })
);

/** Per-day fuel + toll + combined totals ({distanceKm, durationMin, fuelCost, tollCost, cost, pending, hasEstimate}). */
export const dayTotals = derived([dayLegs, stopsByDay], ([$dayLegs, $days]) =>
  $dayLegs.map((legs, dayIdx) => {
    let distanceKm = 0;
    let durationMin = 0;
    let fuelCost = 0;
    let pending = false;
    let hasEstimate = false;
    for (const leg of legs) {
      if (leg.status === 'loading') {
        pending = true;
        continue;
      }
      if (leg.status === 'error') continue;
      distanceKm += leg.distanceKm || 0;
      durationMin += leg.durationMin || 0;
      fuelCost += leg.cost?.total || 0;
      if (leg.estimated) hasEstimate = true;
    }
    const tollCost = ($days[dayIdx] ?? []).reduce((sum, stop) => sum + (Number(stop.tollCost) || 0), 0);
    return { distanceKm, durationMin, fuelCost, tollCost, cost: fuelCost + tollCost, pending, hasEstimate };
  })
);

export const tripTotals = derived(dayTotals, ($dayTotals) =>
  $dayTotals.reduce(
    (acc, d) => ({
      distanceKm: acc.distanceKm + d.distanceKm,
      durationMin: acc.durationMin + d.durationMin,
      fuelCost: acc.fuelCost + d.fuelCost,
      tollCost: acc.tollCost + d.tollCost,
      cost: acc.cost + d.cost,
      pending: acc.pending || d.pending,
      hasEstimate: acc.hasEstimate || d.hasEstimate,
    }),
    { distanceKm: 0, durationMin: 0, fuelCost: 0, tollCost: 0, cost: 0, pending: false, hasEstimate: false }
  )
);
