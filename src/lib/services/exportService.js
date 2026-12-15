import { getAllByIndex } from '../db/database.js';
import { createTrip, addStop } from '../stores/tripStore.js';

const SCHEMA_VERSION = 1;

export async function exportTripToFile(trip) {
  const stops = await getAllByIndex('stops', 'by-trip', trip.id);
  stops.sort((a, b) => a.day - b.day || a.order - b.order);

  const payload = {
    schema: 'roadtrip-planner',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    trip: {
      name: trip.name,
      startDate: trip.startDate,
      endDate: trip.endDate,
      daysCount: trip.daysCount,
    },
    stops: stops.map((s) => ({
      name: s.name,
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      day: s.day,
      order: s.order,
      time: s.time,
      category: s.category,
      notes: s.notes,
      tollCost: s.tollCost || 0,
      avoidTolls: !!s.avoidTolls,
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = trip.name.trim().replace(/[^\p{L}\p{N}\- ]/gu, '').replace(/\s+/g, '-') || 'viaggio';
  a.href = url;
  a.download = `${safeName}.roadtrip.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

class ImportError extends Error {}

export async function importTripFromFile(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new ImportError('Il file non è un JSON valido.');
  }

  if (data?.schema !== 'roadtrip-planner' || !data.trip || !Array.isArray(data.stops)) {
    throw new ImportError('Il file non è un export valido di RoadTrip Planner.');
  }

  const trip = await createTrip({
    name: `${data.trip.name} (importato)`,
    startDate: data.trip.startDate,
    endDate: data.trip.endDate,
    daysCount: data.trip.daysCount,
  });

  for (const stop of data.stops) {
    await addStop({
      name: stop.name,
      address: stop.address,
      lat: stop.lat,
      lng: stop.lng,
      day: stop.day,
      time: stop.time,
      category: stop.category,
      notes: stop.notes,
      tollCost: stop.tollCost,
      avoidTolls: stop.avoidTolls,
    });
  }

  return trip;
}
