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

/** Active top-level view: 'planner' | 'map' | 'vehicle' | 'summary' | 'settings' */
export const activeView = writable('planner');

/** Left-to-right order of the main views (settings sits after them). */
export const VIEW_ORDER = ['planner', 'map', 'vehicle', 'summary', 'settings'];

/** +1 when the last navigation moved "forward" (page enters from the right), -1 backward. */
export const navDirection = writable(1);

/**
 * Live progress of a page-swipe gesture, -1..1 (positive = dragging toward the
 * next page). The bottom bar's glass lens follows it so the two stay in sync.
 */
export const swipeProgress = writable(0);

let previousView = 'planner';
activeView.subscribe((view) => {
  // Runs synchronously on every set, i.e. before the DOM re-renders, so page
  // transitions already know which way to slide.
  const delta = VIEW_ORDER.indexOf(view) - VIEW_ORDER.indexOf(previousView);
  if (delta !== 0) navDirection.set(Math.sign(delta));
  previousView = view;
});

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
