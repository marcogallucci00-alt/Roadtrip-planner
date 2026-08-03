import CalendarDays from '@lucide/svelte/icons/calendar-days';
import Map from '@lucide/svelte/icons/map';
import Fuel from '@lucide/svelte/icons/fuel';
import ClipboardList from '@lucide/svelte/icons/clipboard-list';

export const NAV_ITEMS = [
  { id: 'planner', label: 'Pianifica', icon: CalendarDays },
  { id: 'map', label: 'Mappa', icon: Map },
  { id: 'vehicle', label: 'Veicolo', icon: Fuel },
  { id: 'summary', label: 'Riepilogo', icon: ClipboardList },
];
