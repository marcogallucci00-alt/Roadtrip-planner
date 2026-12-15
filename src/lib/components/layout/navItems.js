import CalendarDays from '@lucide/svelte/icons/calendar-days';
import Map from '@lucide/svelte/icons/map';
import Fuel from '@lucide/svelte/icons/fuel';
import ClipboardList from '@lucide/svelte/icons/clipboard-list';
import Settings from '@lucide/svelte/icons/settings';

export const NAV_ITEMS = [
  { id: 'planner', label: 'Pianifica', icon: CalendarDays },
  { id: 'map', label: 'Mappa', icon: Map },
  { id: 'vehicle', label: 'Veicolo', icon: Fuel },
  { id: 'summary', label: 'Riepilogo', icon: ClipboardList },
];

/** Pinned to the bottom of the sidebar; on phones it lives in the top bar. */
export const SETTINGS_ITEM = { id: 'settings', label: 'Impostazioni', icon: Settings };
