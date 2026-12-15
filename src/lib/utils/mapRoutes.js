import { dayColorHex } from './format.js';

/**
 * Polylines for the map: one per leg, in its own day's colour (by real day
 * number — empty days must not shift the palette). Straight-line estimates and
 * overnight transfers are dashed so they never pass for a road route.
 * @param {number[]} days 1-based day numbers to include
 * @param {Array<Array<object>>} dayLegs per-day legs from routeStore
 * @param {Array<object|null>} dayTransfers per-day transfer legs from routeStore
 */
export function buildDayRoutes(days, dayLegs, dayTransfers) {
  const out = [];
  for (const day of days) {
    const color = dayColorHex(day);
    const transfer = dayTransfers[day - 1];
    if (transfer?.geometry?.length > 1) {
      out.push({ day, points: transfer.geometry, color, dashed: true, opacity: 0.55, weight: 4 });
    }
    for (const leg of dayLegs[day - 1] ?? []) {
      if (leg.geometry?.length > 1) out.push({ day, points: leg.geometry, color, dashed: !!leg.estimated });
    }
  }
  return out;
}
