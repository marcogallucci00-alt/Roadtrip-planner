import { writable, derived } from 'svelte/store';

const THEME_KEY = 'roadtrip:theme'; // 'light' | 'dark' | 'system'
const ONBOARDED_KEY = 'roadtrip:onboarded';

function readTheme() {
  if (typeof localStorage === 'undefined') return 'system';
  return localStorage.getItem(THEME_KEY) ?? 'system';
}

export const theme = writable(readTheme());

theme.subscribe((value) => {
  if (typeof document === 'undefined') return;
  localStorage.setItem(THEME_KEY, value);
  if (value === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', value);
  }
});

export function cycleTheme() {
  theme.update((t) => (t === 'system' ? 'light' : t === 'light' ? 'dark' : 'system'));
}

function readSystemPrefersDark() {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;
}

const systemPrefersDark = writable(readSystemPrefersDark());

if (typeof matchMedia !== 'undefined') {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => systemPrefersDark.set(e.matches));
}

/** Resolves 'system' against the OS preference, so consumers (e.g. map tiles) get a plain boolean. */
export const isDarkMode = derived([theme, systemPrefersDark], ([$theme, $systemPrefersDark]) =>
  $theme === 'dark' || ($theme === 'system' && $systemPrefersDark)
);

export const hasOnboarded = writable(
  typeof localStorage !== 'undefined' && localStorage.getItem(ONBOARDED_KEY) === '1'
);

export function completeOnboarding() {
  hasOnboarded.set(true);
  if (typeof localStorage !== 'undefined') localStorage.setItem(ONBOARDED_KEY, '1');
}

/** Active top-level view: 'planner' | 'map' | 'vehicle' | 'summary' */
export const activeView = writable('planner');

/** Day filter for the map/list: null = all days, otherwise a 1-based day number */
export const dayFilter = writable(null);

/** Category filter: null = all categories */
export const categoryFilter = writable(null);

/** Map mode: 'day' | 'trip' */
export const mapMode = writable('trip');

/** Currently highlighted stop (list <-> map sync) */
export const highlightedStopId = writable(null);

// --- Lightweight toast notifications ---------------------------------------

export const toasts = writable([]);

export function pushToast(message, { type = 'info', duration = 3200 } = {}) {
  const id = Math.random().toString(36).slice(2);
  toasts.update((list) => [...list, { id, message, type }]);
  if (duration > 0) {
    setTimeout(() => dismissToast(id), duration);
  }
  return id;
}

export function dismissToast(id) {
  toasts.update((list) => list.filter((t) => t.id !== id));
}
