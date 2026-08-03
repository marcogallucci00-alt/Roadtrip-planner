// Curated reference table of average fuel/energy prices per country, used to
// suggest a starting price when the user shares their location. These are
// indicative averages (EUR-equivalent) bundled with the app, not a live
// pricing feed — no free, keyless, reliable live fuel-price API exists, so a
// static reference table kept honestly labeled as "indicative" is the
// trustworthy option here. The user can always override the suggestion.
//
// Keyed by ISO 3166-1 alpha-2 country code. Values are €/litro for
// benzina/diesel/gpl and €/kWh for elettrico.

export const FUEL_PRICES_BY_COUNTRY = {
  IT: { benzina: 1.75, diesel: 1.68, gpl: 0.75, elettrico: 0.28 },
  FR: { benzina: 1.72, diesel: 1.71, gpl: 0.95, elettrico: 0.27 },
  DE: { benzina: 1.75, diesel: 1.68, gpl: 0.9, elettrico: 0.38 },
  ES: { benzina: 1.58, diesel: 1.5, gpl: 0.85, elettrico: 0.24 },
  PT: { benzina: 1.72, diesel: 1.58, gpl: 0.85, elettrico: 0.24 },
  AT: { benzina: 1.58, diesel: 1.58, gpl: 0.85, elettrico: 0.3 },
  BE: { benzina: 1.75, diesel: 1.72, gpl: 0.85, elettrico: 0.32 },
  NL: { benzina: 2.05, diesel: 1.75, gpl: 0.95, elettrico: 0.35 },
  LU: { benzina: 1.5, diesel: 1.4, gpl: 0.8, elettrico: 0.22 },
  IE: { benzina: 1.7, diesel: 1.62, gpl: 0.9, elettrico: 0.34 },
  GR: { benzina: 1.85, diesel: 1.7, gpl: 0.85, elettrico: 0.24 },
  FI: { benzina: 1.85, diesel: 1.75, gpl: 0.95, elettrico: 0.22 },
  SE: { benzina: 1.75, diesel: 1.85, gpl: 1.0, elettrico: 0.2 },
  DK: { benzina: 2.0, diesel: 1.85, gpl: 1.0, elettrico: 0.35 },
  NO: { benzina: 2.0, diesel: 1.9, gpl: 1.0, elettrico: 0.18 },
  CH: { benzina: 1.75, diesel: 1.85, gpl: 0.95, elettrico: 0.25 },
  GB: { benzina: 1.65, diesel: 1.72, gpl: 0.85, elettrico: 0.32 },
  PL: { benzina: 1.4, diesel: 1.4, gpl: 0.65, elettrico: 0.2 },
  CZ: { benzina: 1.5, diesel: 1.5, gpl: 0.75, elettrico: 0.24 },
  SK: { benzina: 1.55, diesel: 1.55, gpl: 0.8, elettrico: 0.22 },
  HU: { benzina: 1.5, diesel: 1.55, gpl: 0.75, elettrico: 0.2 },
  RO: { benzina: 1.4, diesel: 1.4, gpl: 0.65, elettrico: 0.18 },
  SI: { benzina: 1.55, diesel: 1.5, gpl: 0.8, elettrico: 0.22 },
  HR: { benzina: 1.5, diesel: 1.45, gpl: 0.75, elettrico: 0.18 },
  BG: { benzina: 1.3, diesel: 1.35, gpl: 0.6, elettrico: 0.16 },
  EE: { benzina: 1.6, diesel: 1.6, gpl: 0.8, elettrico: 0.2 },
  LV: { benzina: 1.6, diesel: 1.6, gpl: 0.8, elettrico: 0.2 },
  LT: { benzina: 1.55, diesel: 1.55, gpl: 0.75, elettrico: 0.18 },
  MT: { benzina: 1.35, diesel: 1.25, gpl: 0.7, elettrico: 0.14 },
  CY: { benzina: 1.5, diesel: 1.45, gpl: 0.8, elettrico: 0.22 },
  US: { benzina: 0.9, diesel: 1.0, gpl: 0.6, elettrico: 0.16 },
  CA: { benzina: 1.05, diesel: 1.1, gpl: 0.65, elettrico: 0.14 },
  AU: { benzina: 1.15, diesel: 1.2, gpl: 0.7, elettrico: 0.28 },
};

/** Italy's figures (already the app's baseline defaults) as a last-resort fallback. */
export const DEFAULT_COUNTRY_PRICES = FUEL_PRICES_BY_COUNTRY.IT;

export function pricesForCountry(countryCode) {
  if (!countryCode) return null;
  return FUEL_PRICES_BY_COUNTRY[countryCode.toUpperCase()] ?? null;
}
