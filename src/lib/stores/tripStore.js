import { writable, derived, get } from 'svelte/store';
import { getAll, getAllByIndex, put, remove, removeWhere, kvGet, kvSet } from '../db/database.js';
import { newId } from '../utils/id.js';

export const trips = writable(/** @type {Array<object>} */ ([]));
export const currentTripId = writable(/** @type {string | null} */ (null));
export const stops = writable(/** @type {Array<object>} */ ([]));
export const isLoading = writable(true);

export const currentTrip = derived([trips, currentTripId], ([$trips, $currentTripId]) =>
  $trips.find((t) => t.id === $currentTripId) ?? null
);

/** Stops grouped by day, each group sorted by `order`. */
export const stopsByDay = derived([stops, currentTrip], ([$stops, $trip]) => {
  const dayCount = $trip?.daysCount ?? 1;
  const groups = Array.from({ length: dayCount }, () => []);
  for (const stop of $stops) {
    const idx = stop.day - 1;
    if (idx >= 0 && idx < groups.length) groups[idx].push(stop);
  }
  groups.forEach((g) => g.sort((a, b) => a.order - b.order));
  return groups;
});

export async function init() {
  isLoading.set(true);
  const allTrips = await getAll('trips');
  allTrips.sort((a, b) => b.updatedAt - a.updatedAt);
  trips.set(allTrips);

  const savedId = await kvGet('currentTripId', null);
  const initialId = allTrips.find((t) => t.id === savedId)?.id ?? allTrips[0]?.id ?? null;
  if (initialId) {
    await selectTrip(initialId);
  } else {
    isLoading.set(false);
  }
}

export async function selectTrip(id) {
  currentTripId.set(id);
  await kvSet('currentTripId', id);
  const tripStops = await getAllByIndex('stops', 'by-trip', id);
  stops.set(tripStops);
  isLoading.set(false);
}

export async function createTrip({ name, startDate, endDate, daysCount }) {
  const now = Date.now();
  const trip = {
    id: newId(),
    name: name?.trim() || 'Nuovo viaggio',
    startDate: startDate || null,
    endDate: endDate || null,
    daysCount: Math.max(1, daysCount || 1),
    activeVehicleId: null,
    createdAt: now,
    updatedAt: now,
  };
  await put('trips', trip);
  trips.update((list) => [trip, ...list]);
  await selectTrip(trip.id);
  return trip;
}

export async function updateTrip(patch) {
  const trip = get(currentTrip);
  if (!trip) return;
  const updated = { ...trip, ...patch, updatedAt: Date.now() };
  await put('trips', updated);
  trips.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
}

export async function deleteTrip(id) {
  await remove('trips', id);
  await removeWhere('stops', 'by-trip', id);
  const remaining = get(trips).filter((t) => t.id !== id);
  trips.set(remaining);
  if (get(currentTripId) === id) {
    if (remaining.length) {
      await selectTrip(remaining[0].id);
    } else {
      currentTripId.set(null);
      stops.set([]);
      await kvSet('currentTripId', null);
    }
  }
}

export async function duplicateTrip(id) {
  const original = get(trips).find((t) => t.id === id);
  if (!original) return;
  const now = Date.now();
  const newTripId = newId();
  const copy = {
    ...original,
    id: newTripId,
    name: `${original.name} (copia)`,
    // Dates don't carry over: a duplicated trip is a template for a future
    // trip, and reusing the same dates would silently double-book them.
    startDate: null,
    endDate: null,
    createdAt: now,
    updatedAt: now,
  };
  await put('trips', copy);
  trips.update((list) => [copy, ...list]);

  const originalStops = await getAllByIndex('stops', 'by-trip', id);
  const stopCopies = originalStops.map((s) => ({
    ...s,
    id: newId(),
    tripId: newTripId,
    createdAt: now,
    updatedAt: now,
  }));
  await Promise.all(stopCopies.map((s) => put('stops', s)));

  await selectTrip(newTripId);
  return copy;
}

function nextOrderForDay(day) {
  const dayStops = get(stops).filter((s) => s.day === day);
  return dayStops.length ? Math.max(...dayStops.map((s) => s.order)) + 1 : 0;
}

export async function addStop({ name, address, lat, lng, day, time, category, notes, tollCost, avoidTolls }) {
  const trip = get(currentTrip);
  if (!trip) throw new Error('Nessun viaggio attivo');
  const now = Date.now();
  const stop = {
    id: newId(),
    tripId: trip.id,
    name: name?.trim() || 'Nuova tappa',
    address: address || '',
    lat,
    lng,
    day: Math.min(Math.max(1, day || 1), trip.daysCount),
    order: nextOrderForDay(day || 1),
    time: time || null,
    category: category || 'poi',
    notes: notes || '',
    tollCost: Number(tollCost) || 0,
    avoidTolls: !!avoidTolls,
    createdAt: now,
    updatedAt: now,
  };
  await put('stops', stop);
  stops.update((list) => [...list, stop]);
  return stop;
}

export async function updateStop(id, patch) {
  const existing = get(stops).find((s) => s.id === id);
  if (!existing) return;
  const updated = { ...existing, ...patch, updatedAt: Date.now() };
  await put('stops', updated);
  stops.update((list) => list.map((s) => (s.id === id ? updated : s)));
}

export async function deleteStop(id) {
  await remove('stops', id);
  stops.update((list) => list.filter((s) => s.id !== id));
}

export async function duplicateStop(id) {
  const original = get(stops).find((s) => s.id === id);
  if (!original) return;
  const now = Date.now();
  const copy = {
    ...original,
    id: newId(),
    name: `${original.name} (copia)`,
    order: original.order + 0.5,
    createdAt: now,
    updatedAt: now,
  };
  await put('stops', copy);
  stops.update((list) => [...list, copy]);
  await normalizeDayOrder(copy.day);
  return copy;
}

/** Reassigns integer `order` 0..n-1 within a day, based on current sort order. */
async function normalizeDayOrder(day) {
  const dayStops = get(stops)
    .filter((s) => s.day === day)
    .sort((a, b) => a.order - b.order);
  const updates = [];
  dayStops.forEach((s, i) => {
    if (s.order !== i) {
      const updated = { ...s, order: i, updatedAt: Date.now() };
      updates.push(updated);
    }
  });
  if (!updates.length) return;
  await Promise.all(updates.map((u) => put('stops', u)));
  stops.update((list) => list.map((s) => updates.find((u) => u.id === s.id) ?? s));
}

/**
 * Applies a drag & drop result for one day column: `orderedStops` is the full,
 * already-reordered array for that day (svelte-dnd-action gives us this on
 * `finalize`). Any stop moved in from another day gets `day` corrected here.
 */
export async function applyDayOrder(day, orderedStops) {
  const now = Date.now();
  const updates = orderedStops.map((s, i) => ({ ...s, day, order: i, updatedAt: now }));
  await Promise.all(updates.map((u) => put('stops', u)));
  stops.update((list) => {
    const others = list.filter((s) => !orderedStops.some((u) => u.id === s.id));
    return [...others, ...updates];
  });
}
