import { writable } from 'svelte/store';
import { kvGet, kvSet } from '../db/database.js';
import { setOrsApiKey } from '../services/routingService.js';

/** OpenRouteService API key, kept only in this device's IndexedDB. */
export const orsKey = writable('');

export async function initSettings() {
  const saved = await kvGet('orsApiKey', '');
  orsKey.set(saved);
  setOrsApiKey(saved);
}

export async function saveOrsKey(key) {
  const clean = (key ?? '').trim();
  await kvSet('orsApiKey', clean);
  orsKey.set(clean);
  setOrsApiKey(clean);
}
