import { writable, derived, get } from 'svelte/store';
import { stopsByDay, currentTrip } from './tripStore.js';
import { getDailyWeather } from '../services/weatherService.js';
import { formatDayDate } from '../utils/format.js';

/** Map<"lat,lng|date", {status:'loading'|'done'|'unavailable'|'error', code?, tempMax?, tempMin?}> */
export const weatherResults = writable(new Map());

let token = 0;

function jobKey(lat, lng, date) {
  return `${lat.toFixed(3)},${lng.toFixed(3)}|${date}`;
}

/** One job per stop (each day's forecast is its first stop's job, kept for the day header). */
function buildStopJobs(daysGroups, trip) {
  if (!trip?.startDate) return [];
  const jobs = [];
  daysGroups.forEach((dayStops, dayIndex) => {
    const date = formatDayDate(trip.startDate, dayIndex + 1);
    if (!date) return;
    dayStops.forEach((stop) => {
      jobs.push({ stopId: stop.id, dayIndex, key: jobKey(stop.lat, stop.lng, date), lat: stop.lat, lng: stop.lng, date });
    });
  });
  return jobs;
}

async function recompute(daysGroups, trip) {
  const myToken = ++token;
  const jobs = buildStopJobs(daysGroups, trip);

  weatherResults.update((map) => {
    const next = new Map(map);
    for (const j of jobs) if (!next.has(j.key)) next.set(j.key, { status: 'loading' });
    return next;
  });

  for (const j of jobs) {
    if (myToken !== token) return;
    if (get(weatherResults).get(j.key)?.status === 'done') continue;

    try {
      const result = await getDailyWeather(j.lat, j.lng, j.date);
      if (myToken !== token) return;
      weatherResults.update((map) => {
        const next = new Map(map);
        next.set(j.key, result ? { status: 'done', ...result } : { status: 'unavailable' });
        return next;
      });
    } catch {
      if (myToken !== token) return;
      weatherResults.update((map) => {
        const next = new Map(map);
        next.set(j.key, { status: 'error' });
        return next;
      });
    }
  }
}

function trigger() {
  recompute(get(stopsByDay), get(currentTrip));
}

stopsByDay.subscribe(trigger);
currentTrip.subscribe(trigger);

/** Per-day forecast (first stop of the day), aligned with stopsByDay — null when there's no date/stop. */
export const dayWeather = derived([stopsByDay, currentTrip, weatherResults], ([$days, $trip, $results]) => {
  const jobs = buildStopJobs($days, $trip);
  const firstJobByDay = new Map();
  for (const j of jobs) if (!firstJobByDay.has(j.dayIndex)) firstJobByDay.set(j.dayIndex, j);
  return $days.map((_, idx) => {
    const job = firstJobByDay.get(idx);
    return job ? ($results.get(job.key) ?? { status: 'loading' }) : null;
  });
});

/** Per-stop forecast: Map<stopId, weatherResult>, for every saved stop (not just the day's first). */
export const stopWeather = derived([stopsByDay, currentTrip, weatherResults], ([$days, $trip, $results]) => {
  const jobs = buildStopJobs($days, $trip);
  const map = new Map();
  for (const j of jobs) map.set(j.stopId, $results.get(j.key) ?? { status: 'loading' });
  return map;
});
