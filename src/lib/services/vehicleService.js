import { getCurrentPosition } from './locationService.js';
import { reverseGeocodeCountry } from './routingService.js';
import { pricesForCountry } from '../data/fuelPrices.js';

/**
 * Locates the user, resolves their country, and returns the reference
 * fuel/energy prices for it. Throws LocationError (unsupported/denied/
 * timeout/unavailable) or resolves null if the country has no price entry.
 * @returns {Promise<{countryName: string, prices: Record<string, number>} | null>}
 */
export async function suggestFuelPriceByLocation() {
  const { lat, lng } = await getCurrentPosition();
  const country = await reverseGeocodeCountry(lat, lng);
  if (!country) return null;
  const prices = pricesForCountry(country.countryCode);
  if (!prices) return { countryName: country.countryName, prices: null };
  return { countryName: country.countryName, prices };
}

/** Fuel/energy cost for a single leg, given the active vehicle's consumption profile. */
export function legCost(distanceKm, vehicle) {
  if (!vehicle || !Number.isFinite(distanceKm)) return null;
  const units = (distanceKm / 100) * vehicle.consumption;
  const total = units * vehicle.fuelPrice;
  return {
    total,
    perPerson: total / Math.max(1, vehicle.occupants),
  };
}

/** Sums an array of leg results ({distanceKm, durationMin, cost}) into totals. */
export function aggregateLegs(legs) {
  return legs.reduce(
    (acc, leg) => ({
      distanceKm: acc.distanceKm + (leg.distanceKm || 0),
      durationMin: acc.durationMin + (leg.durationMin || 0),
      cost: acc.cost + (leg.cost?.total || 0),
    }),
    { distanceKm: 0, durationMin: 0, cost: 0 }
  );
}
