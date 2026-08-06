import { writable, derived, get } from 'svelte/store';
import { dayLegs } from './routeStore.js';
import { reverseGeocodePlace } from '../services/routingService.js';
import { pointAlongPath } from '../utils/geo.js';

// Rest-break guidance for long driving legs: every ~2h of driving is a
// commonly cited safety interval for road trips (not a professional-driver
// legal requirement, just a friendly heuristic).
const BREAK_INTERVAL_MIN = 120;

function legKey(leg) {
  const round = (n) => n.toFixed(4);
  return `${round(leg.from.lat)},${round(leg.from.lng)}|${round(leg.to.lat)},${round(leg.to.lng)}`;
}

function qualifyingLegs(dayLegsList) {
  return dayLegsList.flat().filter((leg) => leg.status === 'done' && leg.durationMin > BREAK_INTERVAL_MIN && leg.geometry?.length >= 2);
}

/** Map<legKey, {status:'loading'|'done', breakCount:number, label:string|null}> */
export const breakResults = writable(new Map());

let token = 0;

async function recompute(dayLegsList) {
  const myToken = ++token;
  const legs = qualifyingLegs(dayLegsList);

  for (const leg of legs) {
    if (myToken !== token) return;
    const key = legKey(leg);
    if (get(breakResults).get(key)?.status === 'done') continue;

    const breakCount = Math.floor(leg.durationMin / BREAK_INTERVAL_MIN);
    const point = pointAlongPath(leg.geometry, BREAK_INTERVAL_MIN / leg.durationMin);
    if (!point) continue;

    breakResults.update((map) => {
      const next = new Map(map);
      next.set(key, { status: 'loading', breakCount, label: null });
      return next;
    });

    let label = null;
    try {
      label = await reverseGeocodePlace(point.lat, point.lng);
    } catch {
      // best-effort: a break suggestion without a place name is still useful
    }
    if (myToken !== token) return;
    breakResults.update((map) => {
      const next = new Map(map);
      next.set(key, { status: 'done', breakCount, label });
      return next;
    });
  }
}

dayLegs.subscribe((legs) => recompute(legs));

/** Per-day array aligned with dayLegs: null for legs under the break threshold. */
export const dayBreaks = derived([dayLegs, breakResults], ([$dayLegs, $results]) =>
  $dayLegs.map((legs) =>
    legs.map((leg) => {
      if (leg.status !== 'done' || leg.durationMin <= BREAK_INTERVAL_MIN || !leg.geometry?.length) return null;
      return $results.get(legKey(leg)) ?? { status: 'loading', breakCount: Math.floor(leg.durationMin / BREAK_INTERVAL_MIN), label: null };
    })
  )
);
