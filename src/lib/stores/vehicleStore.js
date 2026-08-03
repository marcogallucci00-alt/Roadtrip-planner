import { writable, derived, get } from 'svelte/store';
import { getAll, put, remove } from '../db/database.js';
import { newId } from '../utils/id.js';
import { currentTrip, updateTrip } from './tripStore.js';

export const FUEL_TYPES = [
  { id: 'benzina', label: 'Benzina', unit: 'l/100km', priceUnit: '€/litro', defaultPrice: 1.75, electric: false },
  { id: 'diesel', label: 'Diesel', unit: 'l/100km', priceUnit: '€/litro', defaultPrice: 1.65, electric: false },
  { id: 'gpl', label: 'GPL', unit: 'l/100km', priceUnit: '€/litro', defaultPrice: 0.75, electric: false },
  { id: 'elettrico', label: 'Elettrico', unit: 'kWh/100km', priceUnit: '€/kWh', defaultPrice: 0.28, electric: true },
];

export function fuelTypeMeta(id) {
  return FUEL_TYPES.find((f) => f.id === id) ?? FUEL_TYPES[0];
}

export const vehicles = writable(/** @type {Array<object>} */ ([]));

export const activeVehicle = derived([vehicles, currentTrip], ([$vehicles, $trip]) => {
  if (!$trip?.activeVehicleId) return $vehicles[0] ?? null;
  return $vehicles.find((v) => v.id === $trip.activeVehicleId) ?? $vehicles[0] ?? null;
});

export async function initVehicles() {
  const all = await getAll('vehicles');
  if (all.length === 0) {
    const def = await createVehicle({
      name: 'La mia auto',
      fuelType: 'benzina',
      consumption: 6.5,
      fuelPrice: fuelTypeMeta('benzina').defaultPrice,
      occupants: 1,
    });
    vehicles.set([def]);
  } else {
    all.sort((a, b) => a.createdAt - b.createdAt);
    vehicles.set(all);
  }
}

export async function createVehicle({ name, fuelType, consumption, fuelPrice, occupants }) {
  const now = Date.now();
  const vehicle = {
    id: newId(),
    name: name?.trim() || 'Nuovo veicolo',
    fuelType: fuelType || 'benzina',
    consumption: Number(consumption) || 6,
    fuelPrice: Number(fuelPrice) || fuelTypeMeta(fuelType).defaultPrice,
    occupants: Math.max(1, Number(occupants) || 1),
    createdAt: now,
    updatedAt: now,
  };
  await put('vehicles', vehicle);
  vehicles.update((list) => [...list, vehicle]);
  return vehicle;
}

export async function updateVehicle(id, patch) {
  const existing = get(vehicles).find((v) => v.id === id);
  if (!existing) return;
  const updated = { ...existing, ...patch, updatedAt: Date.now() };
  await put('vehicles', updated);
  vehicles.update((list) => list.map((v) => (v.id === id ? updated : v)));
}

export async function deleteVehicle(id) {
  await remove('vehicles', id);
  vehicles.update((list) => list.filter((v) => v.id !== id));
  const trip = get(currentTrip);
  if (trip?.activeVehicleId === id) {
    await updateTrip({ activeVehicleId: null });
  }
}

export async function setActiveVehicle(id) {
  await updateTrip({ activeVehicleId: id });
}
