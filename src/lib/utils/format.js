import Bed from '@lucide/svelte/icons/bed';
import MapPin from '@lucide/svelte/icons/map-pin';
import Utensils from '@lucide/svelte/icons/utensils';
import Wrench from '@lucide/svelte/icons/wrench';

export function formatKm(km) {
  if (km == null || Number.isNaN(km)) return '–';
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function formatDuration(minutes) {
  if (minutes == null || Number.isNaN(minutes)) return '–';
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function formatCurrency(amount, currency = 'EUR') {
  if (amount == null || Number.isNaN(amount)) return '–';
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency }).format(amount);
}

export function formatDate(dateStr, opts = {}) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', ...opts }).format(d);
}

export function formatDayDate(startDate, dayIndex) {
  if (!startDate) return null;
  const d = new Date(startDate + 'T00:00:00');
  d.setDate(d.getDate() + (dayIndex - 1));
  // Build the YYYY-MM-DD string from local date parts, not toISOString():
  // toISOString() converts to UTC first, which silently shifts the date
  // back a day for any timezone ahead of UTC (e.g. Italy in summer, UTC+2).
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dayColorVar(dayIndex) {
  const n = ((dayIndex - 1) % 8) + 1;
  return `var(--day-${n})`;
}

// Same values as the --day-N custom properties in app.css. Kept as plain hex
// too because Leaflet's canvas/SVG renderers need a resolvable color, not a
// var() reference.
export const DAY_COLORS_HEX = [
  '#1f2937',
  '#e8391d',
  '#3b5bdb',
  '#0f8a7d',
  '#c98a0a',
  '#a63d8f',
  '#4d8c2f',
  '#7a5a3a',
];

// Dark-theme counterparts (same as the dark --day-N values in app.css).
export const DAY_COLORS_HEX_DARK = [
  '#e5e7eb',
  '#ff6a4d',
  '#7c93f5',
  '#3cc4b3',
  '#e8b13c',
  '#d77dc4',
  '#86c765',
  '#c49a6c',
];

export function dayColorHex(dayIndex, dark = false) {
  const palette = dark ? DAY_COLORS_HEX_DARK : DAY_COLORS_HEX;
  return palette[(dayIndex - 1) % palette.length];
}

/** Swaps a light-theme day colour for its dark-theme counterpart (anything else passes through). */
export function adaptDayColor(hex, dark) {
  if (!dark) return hex;
  const i = DAY_COLORS_HEX.indexOf(hex);
  return i >= 0 ? DAY_COLORS_HEX_DARK[i] : hex;
}

export const CATEGORIES = [
  { id: 'night', label: 'Tappa notte', icon: Bed, colorVar: '--cat-night' },
  { id: 'poi', label: 'Punto interesse', icon: MapPin, colorVar: '--cat-poi' },
  { id: 'food', label: 'Ristorante', icon: Utensils, colorVar: '--cat-food' },
  { id: 'tech', label: 'Tappa tecnica', icon: Wrench, colorVar: '--cat-tech' },
];

export function categoryMeta(id) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[1];
}
