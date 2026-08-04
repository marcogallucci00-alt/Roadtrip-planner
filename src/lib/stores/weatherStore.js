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

/** First stop of each day is used as "where you'll be" for that day's forecast. */
function buildJobs(daysGroups, trip) {
  if (!trip?.startDate) return [];
  const jobs = [];
  daysGroups.forEach((dayStops, dayIndex) => {
    const firstStop = dayStops[0];
    if (!firstStop) return;
    const date = formatDayDate(trip.startDate, dayIndex + 1);
    if (!date) return;
    jobs.push({ dayIndex, key: jobKey(firstStop.lat, firstStop.lng, date), lat: firstStop.lat, lng: firstStop.lng, date });
  });
  return jobs;
}

async function recompute(daysGroups, trip) {
  const myToken = ++token;
  const jobs = buildJobs(daysGroups, trip);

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

/** Per-day forecast, aligned with stopsByDay (null when there's no date/stop to forecast for). */
export const dayWeather = derived([stopsByDay, currentTrip, weatherResults], ([$days, $trip, $results]) => {
  const jobs = buildJobs($days, $trip);
  const byDayIndex = new Map(jobs.map((j) => [j.dayIndex, $results.get(j.key) ?? { status: 'loading' }]));
  return $days.map((_, idx) => byDayIndex.get(idx) ?? null);
});
