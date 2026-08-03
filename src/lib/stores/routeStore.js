import { writable, derived, get } from 'svelte/store';
import { stopsByDay } from './tripStore.js';
import { activeVehicle } from './vehicleStore.js';
import { routeLeg } from '../services/routingService.js';
import { legCost } from '../services/vehicleService.js';
import { legCacheKey } from '../utils/geo.js';

/** Map<legKey, {status:'loading'|'done'|'error', distanceKm?, durationMin?, cost?, estimated?, error?}> */
export const legResults = writable(new Map());

let token = 0;

async function recompute(daysGroups, vehicle) {
  const myToken = ++token;
  const pairs = [];
  for (const dayStops of daysGroups) {
    for (let i = 0; i < dayStops.length - 1; i++) pairs.push([dayStops[i], dayStops[i + 1]]);
  }

  legResults.update((map) => {
    const next = new Map(map);
    for (const [a, b] of pairs) {
      const key = legCacheKey(a, b);
      if (!next.has(key)) next.set(key, { status: 'loading' });
    }
    return next;
  });

  for (const [a, b] of pairs) {
    if (myToken !== token) return;
    const key = legCacheKey(a, b);
    const existing = get(legResults).get(key);
    if (existing?.status === 'done' && existing.vehicleId === vehicle?.id) continue;

    try {
      const result = await routeLeg({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng });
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

stopsByDay.subscribe((days) => recompute(days, get(activeVehicle)));
activeVehicle.subscribe((vehicle) => recompute(get(stopsByDay), vehicle));

/** Per-day array of leg results aligned with consecutive stop pairs. */
export const dayLegs = derived([stopsByDay, legResults], ([$days, $legs]) =>
  $days.map((dayStops) => {
    const legs = [];
    for (let i = 0; i < dayStops.length - 1; i++) {
      const key = legCacheKey(dayStops[i], dayStops[i + 1]);
      legs.push({ from: dayStops[i], to: dayStops[i + 1], ...($legs.get(key) ?? { status: 'loading' }) });
    }
    return legs;
  })
);

export const dayTotals = derived(dayLegs, ($dayLegs) =>
  $dayLegs.map((legs) => {
    let distanceKm = 0;
    let durationMin = 0;
    let cost = 0;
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
      cost += leg.cost?.total || 0;
      if (leg.estimated) hasEstimate = true;
    }
    return { distanceKm, durationMin, cost, pending, hasEstimate };
  })
);

export const tripTotals = derived(dayTotals, ($dayTotals) =>
  $dayTotals.reduce(
    (acc, d) => ({
      distanceKm: acc.distanceKm + d.distanceKm,
      durationMin: acc.durationMin + d.durationMin,
      cost: acc.cost + d.cost,
      pending: acc.pending || d.pending,
      hasEstimate: acc.hasEstimate || d.hasEstimate,
    }),
    { distanceKm: 0, durationMin: 0, cost: 0, pending: false, hasEstimate: false }
  )
);
