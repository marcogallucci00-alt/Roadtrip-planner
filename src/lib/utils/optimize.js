import { haversineKm } from './geo.js';

/**
 * Reorders stops to reduce total driving distance, using a simple
 * nearest-neighbor heuristic on straight-line distance. The first stop stays
 * fixed (it's usually a deliberate starting point, e.g. leaving the hotel) —
 * only the stops after it get reordered.
 */
export function optimizeStopOrder(stops) {
  if (stops.length <= 2) return stops;

  const [first, ...rest] = stops;
  const remaining = [...rest];
  const ordered = [first];
  let current = first;

  while (remaining.length) {
    let bestIndex = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(current, remaining[i]);
      if (d < bestDistance) {
        bestDistance = d;
        bestIndex = i;
      }
    }
    current = remaining.splice(bestIndex, 1)[0];
    ordered.push(current);
  }

  return ordered;
}
